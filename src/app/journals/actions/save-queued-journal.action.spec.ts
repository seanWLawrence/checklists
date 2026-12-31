import { beforeEach, describe, expect, it, vi } from "vitest";
import { EitherAsync } from "purify-ts/EitherAsync";
import { Right } from "purify-ts/Either";
import { Journal } from "../journal.types";
import { compileQueuedJournal } from "../lib/journal-audio-outbox";
import { saveQueuedJournalAction } from "./save-queued-journal.action";

const mocks = vi.hoisted(() => ({
  eval: vi.fn(),
  after: vi.fn(),
  revalidate: vi.fn(),
  validate: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("next/server", () => ({ after: mocks.after }));
vi.mock("@/lib/auth/validate-user-logged-in", () => ({ validateUserLoggedIn: mocks.validate }));
vi.mock("@/lib/redis/get-client", () => ({ getClient: () => Right({ eval: mocks.eval }) }));
vi.mock("../lib/get-journal-ai-analysis.lib", () => ({ getJournalAiAnalysis: async () => ({ version: 2 }) }));
vi.mock("../lib/upsert-journal-embedding.lib", () => ({ upsertJournalEmbedding: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logger: { warn: vi.fn(), error: vi.fn() } }));

const date = "2026-12-07";
const priorTime = "2026-12-07T04:00:00.000Z";
const id = "2b2a9e99-90f2-4af1-9b19-6b323392656d";
const existingId = "7f34b405-db22-416d-a867-a723bc246bac";
const username = "sample-account";

const makeForm = () => compileQueuedJournal({
  id,
  username,
  fields: [["createdAtLocal", date], ["content", "## Highlights\n\nTyped note"], ["ratingMood", "4"], ["ratingEnergy", "3"], ["ratingProductivity", "2"], ["goalActionIds", JSON.stringify([existingId])]],
  audio: [{
    file: new File(["sample"], "memo.m4a", { type: "audio/mp4" }),
    transcriptionMode: "auto",
    asset: { filename: "recording.m4a", caption: "memo.m4a", variant: "audio", fileSizeBytes: 6, transcriptionMetadata: undefined },
    transcript: { raw: "Spoken words", structured: "## Highlights\n\nSpoken note" },
  }],
});

const addingExistingMetadata = (form: FormData) => {
  form.set("existingCreatedAtLocal", date);
  form.set("metadata", JSON.stringify({
    id: existingId,
    createdAtIso: priorTime,
    updatedAtIso: priorTime,
    user: { username },
  }));
  return form;
};

const decodeWrittenJournal = () => {
  const [script, keys, args] = mocks.eval.mock.calls[0]!;
  const hash = JSON.parse(args[3]);
  const normalized = {
    ...hash,
    entry: JSON.parse(hash.entry),
    user: JSON.parse(hash.user),
    checkIn: JSON.parse(hash.checkIn),
    analysis: JSON.parse(hash.analysis),
  };
  return { script, keys, args, journal: Journal.decode(normalized).unsafeCoerce() };
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.eval.mockResolvedValue("saved");
  mocks.validate.mockReturnValue(EitherAsync(async () => ({ username })));
});

describe("saveQueuedJournalAction", () => {
  it("saves a new queued entry with its recording, transcript, and ratings", async () => {
    expect(await saveQueuedJournalAction({ username, id, form: makeForm() })).toBe("saved");
    const { keys, args, journal } = decodeWrittenJournal();
    expect(keys).toEqual([`user#${username}#journal-v2#${date}`]);
    expect(args.slice(0, 3)).toEqual([id, "", ""]);
    expect(journal.id).toBe(id);
    expect(journal.entry.content).toContain("Typed note");
    expect(journal.entry.content).toContain("Spoken note");
    expect(journal.entry.transcriptionRaw).toContain("Spoken words");
    expect(journal.entry.assets?.[0]?.filename).toBe("recording.m4a");
    expect(journal.checkIn.ratings?.mood).toBe(4);
    expect(journal.checkIn.goalActionIds).toEqual([existingId]);
    expect(mocks.after).toHaveBeenCalledOnce();
  });

  it("preserves existing identity and checks the exact edit version", async () => {
    expect(await saveQueuedJournalAction({ username, id, form: addingExistingMetadata(makeForm()) })).toBe("saved");
    const { args, journal } = decodeWrittenJournal();
    expect(args.slice(0, 3)).toEqual([id, existingId, priorTime]);
    expect(journal.id).toBe(existingId);
    expect(journal.createdAtIso.toISOString()).toBe(priorTime);
    expect(journal.updatedAtIso.toISOString()).not.toBe(priorTime);
  });

  it("reports a conflict without indexing or revalidating", async () => {
    mocks.eval.mockResolvedValue("conflict");
    expect(await saveQueuedJournalAction({ username, id, form: addingExistingMetadata(makeForm()) })).toBe("conflict");
    expect(mocks.after).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("acknowledges a retried save without indexing it a second time", async () => {
    mocks.eval.mockResolvedValue("already-saved");
    expect(await saveQueuedJournalAction({ username, id, form: makeForm() })).toBe("saved");
    expect(mocks.after).not.toHaveBeenCalled();
  });

  it("never reports a committed journal as failed if scheduling indexing throws", async () => {
    mocks.after.mockImplementation(() => { throw new Error("not available"); });
    expect(await saveQueuedJournalAction({ username, id, form: makeForm() })).toBe("saved");
  });

  it("does not write a draft from a different account or malformed metadata", async () => {
    const form = addingExistingMetadata(makeForm());
    form.set("metadata", "invalid");
    expect(await saveQueuedJournalAction({ username, id, form })).toBe("invalid");
    expect(await saveQueuedJournalAction({ username: "another-account", id, form: makeForm() })).toBe("sign-in");
    expect(mocks.eval).not.toHaveBeenCalled();
  });
});
