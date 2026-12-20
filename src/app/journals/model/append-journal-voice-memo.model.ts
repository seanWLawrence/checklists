import "@nobush/server-only";

import { createHash, randomUUID } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { AWS_BUCKET_NAME } from "@/lib/env.server";
import { s3Client } from "@/lib/aws/s3/s3-client";
import { getClient } from "@/lib/redis/get-client";
import { metadata } from "@/lib/redis/metadata.factory";
import type { User } from "@/lib/types";
import { Journal, type CreatedAtLocal, type JournalAsset } from "../journal.types";
import { getJournalKey } from "./get-journal.model";
import { writeJournal } from "./write-journal.model";

export const MAX_VOICE_MEMO_BYTES = 4_000_000;

async function putVoiceMemo({ filename, body }: { filename: string; body: Buffer }) {
  await s3Client.send(new PutObjectCommand({
    Bucket: AWS_BUCKET_NAME,
    Key: filename,
    Body: body,
    ContentType: "audio/mp4",
  }));
}
async function discardUnusedMemo(filename: string) {
  await s3Client.send(new DeleteObjectCommand({ Bucket: AWS_BUCKET_NAME, Key: filename }));
}

async function readJournal({ user, date }: { user: User; date: CreatedAtLocal }) {
  const redis = getClient({}).unsafeCoerce();
  const row = await redis.hgetall(getJournalKey({ user, createdAtLocal: date }));
  return row === null ? null : Journal.decode(row).unsafeCoerce();
}

export async function appendJournalVoiceMemo({
  user,
  date,
  body,
  read = readJournal,
  put = putVoiceMemo,
  write = writeJournal,
  discard = discardUnusedMemo,
}: {
  user: User;
  date: CreatedAtLocal;
  body: Buffer;
  read?: typeof readJournal;
  put?: typeof putVoiceMemo;
  write?: typeof writeJournal;
  discard?: typeof discardUnusedMemo;
}): Promise<"saved" | "already-saved" | "conflict"> {
  // Deduplicate by recording bytes and date, but never reuse the S3 key of a deleted asset.
  const digest = createHash("sha256").update(JSON.stringify([user.username, date])).update(body).digest("hex");
  const prefix = `journal-voice-${digest}-`;
  const filename = `${prefix}${randomUUID()}.m4a`;
  const asset: JournalAsset = {
    variant: "audio",
    filename,
    caption: "Voice memo",
    fileSizeBytes: body.length,
    transcriptionMetadata: undefined,
  };
  let uploaded = false;
  for (let attempt = 0; attempt < 4; attempt++) {
    const prior = await read({ user, date });
    const duplicate = prior?.entry.assets?.find((item) => item.filename.startsWith(prefix));
    if (duplicate) {
      if (uploaded && duplicate.filename !== filename) await discard(filename).catch(() => {});
      return "already-saved";
    }

    if (!uploaded) {
      await put({ filename, body });
      uploaded = true;
    }
    const journal: Journal = prior
      ? {
        ...prior,
        // A millisecond clock collision must not allow a stale web form to overwrite a new memo.
        updatedAtIso: new Date(Math.max(Date.now(), prior.updatedAtIso.getTime() + 1)),
        entry: { ...prior.entry, assets: [...(prior.entry.assets ?? []), asset] },
      }
      : Journal.decode({
        ...metadata(user),
        schemaVersion: 2,
        createdAtLocal: date,
        entry: { assets: [asset] },
        checkIn: {},
      }).unsafeCoerce();
    if (await write({ journal, prior: prior ?? undefined })) return "saved";
  }
  if (uploaded) await discard(filename).catch(() => {});
  return "conflict";
}
