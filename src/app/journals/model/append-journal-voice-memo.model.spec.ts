import { Buffer } from "node:buffer";
import { expect, test, vi } from "vitest";
import { Journal } from "../journal.types";
import { appendJournalVoiceMemo } from "./append-journal-voice-memo.model";

const user = { username: "sean" };
const date = "2026-12-20";
const input = { user, date, body: Buffer.from("fake memo body") } as const;

test("creates a journal when missing and suppresses a replay with identical bytes", async () => {
  let stored: Journal | null = null;
  const put = vi.fn().mockResolvedValue(undefined);
  const write = vi.fn().mockImplementation(async ({ journal }) => {
    stored = journal;
    return true;
  });
  const deps = { read: async () => stored, put, write };
  expect(await appendJournalVoiceMemo({ ...input, ...deps })).toBe("saved");
  expect(await appendJournalVoiceMemo({ ...input, ...deps })).toBe("already-saved");
  expect(write).toHaveBeenCalledTimes(1);
  expect(put).toHaveBeenCalledTimes(1);
  expect(stored).toMatchObject({ createdAtLocal: date, entry: { assets: [{ caption: "Voice memo", variant: "audio" }] } });
});

test("rebases over a concurrent write and preserves content, ratings, and assets", async () => {
  const prior = Journal.decode({
    id: "123e4567-e89b-12d3-a456-426614174000",
    schemaVersion: 2, createdAtLocal: date, user,
    createdAtIso: "2026-12-20T00:00:00.000Z", updatedAtIso: "2026-12-20T00:00:00.000Z",
    entry: { content: "Original", assets: [{ caption: "Photo", filename: "photo.png", variant: "image" }] },
    checkIn: { ratings: { mood: 5 } },
  }).unsafeCoerce();
  const latest: Journal = { ...prior, entry: { ...prior.entry, content: "Edited while uploading" } };
  const read = vi.fn().mockResolvedValueOnce(prior).mockResolvedValueOnce(latest);
  const put = vi.fn().mockResolvedValue(undefined);
  const write = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  expect(await appendJournalVoiceMemo({ ...input, read, put, write })).toBe("saved");
  expect(write).toHaveBeenLastCalledWith({
    prior: latest,
    journal: expect.objectContaining({
      checkIn: latest.checkIn,
      entry: expect.objectContaining({
        content: "Edited while uploading",
        assets: [latest.entry.assets?.[0], expect.objectContaining({ variant: "audio" })],
      }),
    }),
  });
  expect(put).toHaveBeenCalledTimes(1);
});
