import { describe, expect, it, vi } from "vitest";
import { advanceQueuedJournal, compileQueuedJournal, type QueuedJournal } from "./journal-audio-outbox";

const asset = { filename: "stored.m4a", caption: "Memo", variant: "audio" as const, fileSizeBytes: 5, transcriptionMetadata: undefined };
const draft = (mode: "auto" | "skip" = "auto"): QueuedJournal => ({
  id: "queued-save",
  username: "test-account",
  fields: [["content", "## Highlights\n\nTyped note"], ["transcriptionRaw", "Prior note"], ["createdAtLocal", "2026-12-07"]],
  audio: [{ file: new File(["audio"], "Memo.m4a", { type: "audio/mp4" }), transcriptionMode: mode }],
});

describe("journal audio queue", () => {
  it("keeps the original fields and merges the completed recording once", () => {
    const queued = draft();
    queued.audio[0]!.asset = asset;
    queued.audio[0]!.transcript = { raw: "raw words", structured: "## Highlights\n\nSpoken note" };
    queued.audio.push({ ...queued.audio[0]! });
    const form = compileQueuedJournal(queued);
    expect(form.get("createdAtLocal")).toBe("2026-12-07");
    expect(form.get("content")).toContain("Typed note");
    expect(form.get("content")).toContain("Spoken note");
    expect(form.get("transcriptionRaw")).toBe("Prior note\n\n[stored.m4a]\nraw words");
    expect(JSON.parse(String(form.get("assets")))).toEqual([{ filename: asset.filename, caption: asset.caption, variant: asset.variant, fileSizeBytes: 5 }]);
  });

  it("keeps finished upload and audio on disk if transcription is interrupted", async () => {
    let stored = draft();
    const put = async (value: QueuedJournal) => { stored = structuredClone(value); };
    const upload = vi.fn(async () => asset);
    const save = vi.fn(async () => {});
    expect(await advanceQueuedJournal({
      draft: stored, put, upload, save,
      transcribe: async () => { throw new Error("Offline"); },
    })).toBe(false);
    expect(stored.error).toBe("Offline");
    expect(stored.audio[0]?.file.size).toBe(5);
    expect(stored.audio[0]?.asset).toEqual(asset);
    expect(save).not.toHaveBeenCalled();

    expect(await advanceQueuedJournal({
      draft: stored, put, upload, save,
      transcribe: async () => ({ metadata: undefined, raw: "words", structured: "## Highlights\n\nWords" }),
    })).toBe(true);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("never transcribes a Record-only clip", async () => {
    const transcribe = vi.fn(async () => ({ metadata: undefined, raw: "", structured: "" }));
    const save = vi.fn(async () => {});
    expect(await advanceQueuedJournal({
      draft: draft("skip"), put: async () => {}, upload: async () => asset, transcribe, save,
    })).toBe(true);
    expect(transcribe).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledTimes(1);
  });
});
