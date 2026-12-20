import "@nobush/server-only";

import { randomUUID } from "node:crypto";
import { Codec, GetType, number, oneOf, exactly } from "purify-ts/Codec";
import { getClient } from "@/lib/redis/get-client";
import { metadata } from "@/lib/redis/metadata.factory";
import type { User } from "@/lib/types";
import {
  inspectJournalAudio,
  presignJournalAudioPut,
  JOURNAL_AUDIO_CONTENT_TYPE,
  JOURNAL_AUDIO_URL_SECONDS,
} from "@/lib/aws/s3/journal-audio-direct-upload";
import { CreatedAtLocal, Journal, type JournalAsset } from "../journal.types";
import { getJournalKey } from "./get-journal.model";
import { writeJournal } from "./write-journal.model";

export const MAX_DIRECT_AUDIO_BYTES = 128_000_000;
const SESSION_SECONDS = 24 * 60 * 60;

const reservePrepare = `
local count = tonumber(redis.call("GET", KEYS[1]) or "0")
if count >= 8 then return math.max(redis.call("TTL", KEYS[1]), 1) end
if redis.call("INCR", KEYS[1]) == 1 then redis.call("EXPIRE", KEYS[1], 600) end
return 0
`;

const UploadSession = Codec.interface({
  date: CreatedAtLocal,
  sizeBytes: number,
  status: oneOf([exactly("pending"), exactly("completed")]),
});
type UploadSession = GetType<typeof UploadSession>;

function sessionKey({ user, uploadId }: { user: User; uploadId: string }) {
  return `user#${user.username}#journal-voice-upload#${uploadId}`;
}

function filenameFor(uploadId: string) {
  return `journal-voice-direct-${uploadId}.m4a`;
}

export async function prepareJournalAudio({
  user, date, sizeBytes,
}: {
  user: User;
  date: CreatedAtLocal;
  sizeBytes: number;
}) {
  const redis = getClient({}).unsafeCoerce();
  const retryAfter = await redis.eval(reservePrepare, [`user#${user.username}#journal-voice-prepare-limit`], []);
  if (typeof retryAfter !== "number" || !Number.isInteger(retryAfter) || retryAfter < 0) throw new Error("Could not reserve upload capacity");
  if (retryAfter > 0) return { ok: false as const, retryAfter };
  const uploadId = randomUUID();
  const uploadUrl = await presignJournalAudioPut({ filename: filenameFor(uploadId), sizeBytes });
  const session: UploadSession = { date, sizeBytes, status: "pending" };
  if (await redis.set(sessionKey({ user, uploadId }), session, { nx: true, ex: SESSION_SECONDS }) !== "OK") {
    throw new Error("Could not create an upload session");
  }
  return { ok: true as const, upload: {
    uploadId, uploadUrl, expiresIn: JOURNAL_AUDIO_URL_SECONDS,
    uploadHeaders: {
      "Content-Type": JOURNAL_AUDIO_CONTENT_TYPE,
      "Content-Length": String(sizeBytes),
      "If-None-Match": "*",
    },
  } };
}

async function getUploadSession(key: string): Promise<UploadSession | null> {
  const redis = getClient({}).unsafeCoerce();
  const raw = await redis.get(key);
  return raw === null ? null : UploadSession.decode(raw).unsafeCoerce();
}

async function readJournal({ user, date }: { user: User; date: CreatedAtLocal }) {
  const redis = getClient({}).unsafeCoerce();
  const row = await redis.hgetall(getJournalKey({ user, createdAtLocal: date }));
  return row === null ? null : Journal.decode(row).unsafeCoerce();
}

type Finalized =
  | { status: "saved" | "already-saved"; date: CreatedAtLocal }
  | { status: "unknown" | "incomplete" | "mismatch" | "conflict" };

export async function finalizeJournalAudio({
  user, uploadId, readSession = getUploadSession, inspect = inspectJournalAudio,
  read = readJournal, write = writeJournal,
}: {
  user: User;
  uploadId: string;
  readSession?: typeof getUploadSession;
  inspect?: typeof inspectJournalAudio;
  read?: typeof readJournal;
  write?: typeof writeJournal;
}): Promise<Finalized> {
  const key = sessionKey({ user, uploadId });
  const session = await readSession(key);
  if (!session) return { status: "unknown" };
  const { date, sizeBytes } = session;
  if (session.status === "completed") return { status: "already-saved", date };

  const filename = filenameFor(uploadId);
  const valid = await inspect({ filename, sizeBytes });
  if (valid !== "valid") {
    // A concurrent finalize followed by deletion can legitimately remove the object.
    if ((await readSession(key))?.status === "completed") return { status: "already-saved", date };
    return { status: valid === "missing" ? "incomplete" : "mismatch" };
  }

  const asset: JournalAsset = {
    variant: "audio", filename, caption: "Voice memo", fileSizeBytes: sizeBytes, transcriptionMetadata: undefined,
  };
  for (let attempt = 0; attempt < 4; attempt++) {
    const prior = await read({ user, date });
    const journal: Journal = prior
      ? {
        ...prior,
        updatedAtIso: new Date(Math.max(Date.now(), prior.updatedAtIso.getTime() + 1)),
        entry: { ...prior.entry, assets: [...(prior.entry.assets ?? []), asset] },
      }
      : Journal.decode({
        ...metadata(user), user, schemaVersion: 2, createdAtLocal: date, entry: { assets: [asset] }, checkIn: {},
      }).unsafeCoerce();
    if (await write({ journal, prior: prior ?? undefined, uploadSessionKey: key })) {
      return { status: "saved", date };
    }
    const latest = await readSession(key);
    if (!latest) return { status: "unknown" };
    if (latest.status === "completed") return { status: "already-saved", date };
  }
  return { status: "conflict" };
}
