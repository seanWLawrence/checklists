import { HeadObjectCommand, GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { expect, test, vi } from "vitest";
import { inspectJournalAudio, presignJournalAudioPut } from "./journal-audio-direct-upload";

const filename = "journal-voice-direct-demo.m4a";
const sizeBytes = 9_000_000;

test("official SDK signs exact size and type plus a one-write condition", async () => {
  const client = new S3Client({
    region: "us-east-1",
    credentials: { accessKeyId: "unit-test", secretAccessKey: "unit-test" },
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  const signed = new URL(await presignJournalAudioPut({ filename, sizeBytes, client, bucket: "example-bucket" }));
  expect(signed.pathname).toContain(filename);
  expect(signed.searchParams.get("X-Amz-Expires")).toBe("600");
  expect(signed.searchParams.get("X-Amz-SignedHeaders")?.split(";")).toEqual(
    expect.arrayContaining(["content-length", "content-type", "if-none-match"]),
  );
  expect([...signed.searchParams.keys()].some((key) => /^x-amz-checksum-/i.test(key))).toBe(false);
});

const prefix = () => new Uint8Array(Buffer.from("00000018667479704d34412000000000", "hex"));

function stream(bytes: Uint8Array) {
  return new ReadableStream<Uint8Array>({ start: (controller) => {
    controller.enqueue(bytes);
    controller.close();
  }});
}

test("finalization inspects only an ETag-pinned 16-byte range of the declared object", async () => {
  const send = vi.fn()
    .mockResolvedValueOnce({ ContentLength: sizeBytes, ContentType: "audio/mp4", ETag: '"test"' })
    .mockResolvedValueOnce({
      ContentLength: 16, ContentRange: `bytes 0-15/${sizeBytes}`,
      Body: { transformToWebStream: () => stream(prefix()) },
    });
  const client = { send } as unknown as S3Client;
  expect(await inspectJournalAudio({ filename, sizeBytes, client, bucket: "dummy" })).toBe("valid");
  expect(send.mock.calls[0][0]).toBeInstanceOf(HeadObjectCommand);
  expect(send.mock.calls[1][0]).toBeInstanceOf(GetObjectCommand);
  expect(send.mock.calls[1][0].input).toMatchObject({ Key: filename, Range: "bytes=0-15", IfMatch: '"test"' });
});

test("does not accept a full-object GET when the range was not honored", async () => {
  const body = { transformToWebStream: () => stream(prefix()) };
  const send = vi.fn()
    .mockResolvedValueOnce({ ContentLength: sizeBytes, ContentType: "audio/mp4", ETag: '"test"' })
    .mockResolvedValueOnce({ ContentLength: sizeBytes, Body: body });
  expect(await inspectJournalAudio({ filename, sizeBytes, client: { send } as unknown as S3Client })).toBe("mismatch");
});

test("distinguishes a missing upload from an incorrect object length", async () => {
  const send = vi.fn().mockRejectedValueOnce({ $metadata: { httpStatusCode: 404 } })
    .mockResolvedValueOnce({ ContentLength: 100, ContentType: "audio/mp4", ETag: '"test"' });
  const client = { send } as unknown as S3Client;
  expect(await inspectJournalAudio({ filename, sizeBytes, client })).toBe("missing");
  expect(await inspectJournalAudio({ filename, sizeBytes, client })).toBe("mismatch");
  expect(send).toHaveBeenCalledTimes(2);
});
