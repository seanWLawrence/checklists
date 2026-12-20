import { expect, test, vi } from "vitest";
import { Journal } from "../journal.types";
import { finalizeJournalAudio } from "./journal-audio-direct-upload.model";

const user = { username: "sample" };
const uploadId = "123e4567-e89b-42d3-a456-426614174000";
const input = { user, uploadId } as const;
const session = { date: "2026-12-20", sizeBytes: 8_000_000, status: "pending" } as const;
const other = { username: "other" };

test("does not inspect or write another account's upload", async () => {
  const readSession = vi.fn(async (key: string) => key.startsWith("user#sample#") ? session : null);
  const inspect = vi.fn();
  const write = vi.fn();
  expect(await finalizeJournalAudio({ user: other, uploadId, readSession, inspect, write })).toEqual({ status: "unknown" });
  expect(inspect).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});

test.each([["missing", "incomplete"], ["mismatch", "mismatch"]] as const)(
  "does not append a %s object",
  async (inspection, status) => {
    const write = vi.fn();
    expect(await finalizeJournalAudio({
      ...input, readSession: async () => session, inspect: async () => inspection, write,
    })).toEqual({ status });
    expect(write).not.toHaveBeenCalled();
  },
);

test("reuses the completed receipt even after an attachment was deleted", async () => {
  const inspect = vi.fn();
  const write = vi.fn();
  expect(await finalizeJournalAudio({
    ...input, readSession: async () => ({ ...session, status: "completed" }), inspect, write,
  })).toEqual({ status: "already-saved", date: session.date });
  expect(inspect).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});

test("on successful CAS writes one asset and includes the owner-scoped completion key", async () => {
  const before = Journal.decode({
    id: "123e4567-e89b-12d3-a456-426614174000",
    user, createdAtLocal: session.date, schemaVersion: 2,
    createdAtIso: "2026-12-20T10:00:00.000Z", updatedAtIso: "2026-12-20T10:00:00.000Z",
    entry: { content: "Keep this", transcriptionRaw: "Transcript" }, checkIn: { ratings: { mood: 5 } },
  }).unsafeCoerce();
  const write = vi.fn().mockResolvedValue(true);
  expect(await finalizeJournalAudio({
    ...input, readSession: async () => session, inspect: async () => "valid", read: async () => before, write,
  })).toEqual({ status: "saved", date: session.date });
  expect(write.mock.calls[0][0]).toMatchObject({
    prior: before,
    uploadSessionKey: `user#sample#journal-voice-upload#${uploadId}`,
    journal: { checkIn: before.checkIn, entry: {
      content: "Keep this", transcriptionRaw: "Transcript", assets: [expect.objectContaining({ variant: "audio" })],
    }},
  });
});

test("concurrent finalize conflict checks the receipt rather than appending twice", async () => {
  const readSession = vi.fn().mockResolvedValueOnce(session).mockResolvedValueOnce({ ...session, status: "completed" });
  const write = vi.fn().mockResolvedValue(false);
  expect(await finalizeJournalAudio({
    ...input, inspect: async () => "valid", readSession, read: async () => null, write,
  })).toEqual({ status: "already-saved", date: session.date });
  expect(write).toHaveBeenCalledTimes(1);
});
