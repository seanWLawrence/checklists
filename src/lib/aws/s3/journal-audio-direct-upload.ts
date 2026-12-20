import "@nobush/server-only";

import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { AWS_BUCKET_NAME } from "@/lib/env.server";
import { awsClientConfiguration } from "@/lib/aws/aws-client-configuration";
import { s3Client } from "@/lib/aws/s3/s3-client";

export const JOURNAL_AUDIO_CONTENT_TYPE = "audio/mp4";
export const JOURNAL_AUDIO_URL_SECONDS = 600;
const PREFIX_BYTES = 16;

// The browser adds no SDK checksum: length/type/conditional headers are signed,
// and S3 validates the exact request shape. Keep the ordinary asset client unchanged.
const presigner = new S3Client({
  ...awsClientConfiguration,
  requestChecksumCalculation: "WHEN_REQUIRED",
});

export async function presignJournalAudioPut({
  filename,
  sizeBytes,
  client = presigner,
  bucket = AWS_BUCKET_NAME,
}: {
  filename: string;
  sizeBytes: number;
  client?: S3Client;
  bucket?: string;
}): Promise<string> {
  const url = await getSignedUrl(client, new PutObjectCommand({
    Bucket: bucket,
    Key: filename,
    ContentType: JOURNAL_AUDIO_CONTENT_TYPE,
    ContentLength: sizeBytes,
    IfNoneMatch: "*",
  }), {
    expiresIn: JOURNAL_AUDIO_URL_SECONDS,
    signableHeaders: new Set(["content-type", "content-length", "if-none-match"]),
  });
  // Fail closed if a future SDK change drops a constraint on the upload URL.
  const query = new URL(url).searchParams;
  const signed = (query.get("X-Amz-SignedHeaders") ?? "").split(";");
  if (["content-type", "content-length", "if-none-match"].some((name) => !signed.includes(name)) ||
      [...query.keys()].some((name) => name.toLowerCase().startsWith("x-amz-checksum-"))) {
    throw new Error("Unexpected journal upload signature headers");
  }
  return url;
}

function sourceStatus(error: unknown) {
  if (typeof error !== "object" || !error || !("$metadata" in error)) return undefined;
  const metadata: unknown = error.$metadata;
  if (typeof metadata !== "object" || !metadata || !("httpStatusCode" in metadata)) return undefined;
  return metadata.httpStatusCode;
}

export async function inspectJournalAudio({
  filename,
  sizeBytes,
  client = s3Client,
  bucket = AWS_BUCKET_NAME,
}: {
  filename: string;
  sizeBytes: number;
  client?: S3Client;
  bucket?: string;
}): Promise<"valid" | "missing" | "mismatch"> {
  try {
    const head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: filename }));
    if (head.ContentLength !== sizeBytes || head.ContentType !== JOURNAL_AUDIO_CONTENT_TYPE || !head.ETag) {
      return "mismatch";
    }

    const response = await client.send(new GetObjectCommand({
      Bucket: bucket, Key: filename, IfMatch: head.ETag, Range: `bytes=0-${PREFIX_BYTES - 1}`,
    }));
    if (!response.Body) return "mismatch";
    const reader = response.Body.transformToWebStream().getReader();
    try {
      if (response.ContentLength !== PREFIX_BYTES || response.ContentRange !== `bytes 0-${PREFIX_BYTES - 1}/${sizeBytes}`) {
        return "mismatch";
      }
      const prefix = Buffer.alloc(PREFIX_BYTES);
      let offset = 0;
      while (offset < PREFIX_BYTES) {
        const chunk = await reader.read();
        if (chunk.done || chunk.value.byteLength > PREFIX_BYTES - offset) return "mismatch";
        prefix.set(chunk.value, offset);
        offset += chunk.value.byteLength;
      }
      const boxSize = prefix.readUInt32BE(0);
      return boxSize >= PREFIX_BYTES && boxSize <= sizeBytes && prefix.toString("latin1", 4, 8) === "ftyp"
        ? "valid"
        : "mismatch";
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  } catch (error) {
    const status = sourceStatus(error);
    if (status === 404) return "missing";
    if (status === 412 || status === 416) return "mismatch";
    // With Put/Get but no ListBucket policy, S3 may use 403 for missing keys.
    if (status === 403) return "missing";
    throw error;
  }
}
