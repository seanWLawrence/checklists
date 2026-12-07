import { afterEach, describe, expect, it, vi } from "vitest";
import { setJournalAudioPreview } from "./journal-audio-preview";

afterEach(() => vi.unstubAllGlobals());

describe("journal audio preview", () => {
  it("only changes the current account's local opt-in", () => {
    const state = new Map<string, string>();
    const dispatchEvent = vi.fn();
    vi.stubGlobal("window", {
      indexedDB: {},
      localStorage: { setItem: (key: string, value: string) => state.set(key, value) },
      dispatchEvent,
    });

    expect(setJournalAudioPreview("one", true)).toBe(true);
    expect(state.get("checklists:journal-audio-preview:one")).toBe("enabled");
    expect(state.has("checklists:journal-audio-preview:other")).toBe(false);
    expect(setJournalAudioPreview("one", false)).toBe(true);
    expect(state.get("checklists:journal-audio-preview:one")).toBe("paused");
    expect(dispatchEvent).toHaveBeenCalledTimes(2);
  });

  it("doesn't opt in when browser storage is unavailable", () => {
    const setItem = vi.fn();
    vi.stubGlobal("window", { localStorage: { setItem } });
    expect(setJournalAudioPreview("one", true)).toBe(false);
    expect(setItem).not.toHaveBeenCalled();
    vi.stubGlobal("window", { indexedDB: {}, localStorage: { setItem: () => { throw Error("blocked"); } } });
    expect(setJournalAudioPreview("one", true)).toBe(false);
  });
});
