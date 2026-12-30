// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Left } from "purify-ts/Either";
import { uploadAsset } from "@/lib/upload-asset";
import { advanceQueuedJournal, type QueuedJournal } from "../lib/journal-audio-outbox";
import { getQueuedJournals, putQueuedJournal, updateFailedQueuedJournal } from "../lib/journal-audio-storage";
import { JournalAudioOutbox } from "./journal-audio-outbox.client";

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/hooks/use-transcription", () => ({ runTranscription: vi.fn() }));
vi.mock("@/lib/upload-asset", () => ({ uploadAsset: vi.fn() }));
vi.mock("../actions/save-queued-journal.action", () => ({ saveQueuedJournalAction: vi.fn() }));
vi.mock("../lib/journal-audio-outbox", () => ({ advanceQueuedJournal: vi.fn() }));
vi.mock("../lib/journal-audio-storage", () => ({
  getQueuedJournals: vi.fn(),
  putQueuedJournal: vi.fn(),
  removeQueuedJournal: vi.fn(),
  subscribeToQueuedJournals: () => () => {},
  updateFailedQueuedJournal: vi.fn(),
}));

const router = { refresh: vi.fn() };
const failed: QueuedJournal = {
  id: "failed",
  username: "user",
  fields: [["createdAtLocal", "2026-12-06"]],
  audio: [{ file: new File(["audio"], "memo.m4a"), transcriptionMode: "auto" }],
  error: "Couldn’t upload.",
};
const pending = {
  ...failed,
  id: "pending",
  fields: [["createdAtLocal", "2026-12-07"]] as QueuedJournal["fields"],
  error: undefined,
};

beforeEach(() => {
  vi.stubGlobal("indexedDB", {});
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  vi.spyOn(window, "confirm").mockReturnValue(false);
  vi.mocked(getQueuedJournals).mockResolvedValue([failed, pending]);
  vi.mocked(updateFailedQueuedJournal).mockResolvedValue(true);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  vi.clearAllMocks();
});

describe("failed journal upload controls", () => {
  it("asks for confirmation and removes only the failed draft after discarding", async () => {
    render(<JournalAudioOutbox username="user" />);
    const discard = await screen.findByRole("button", { name: "Discard failed upload" });
    expect(screen.getAllByRole("button", { name: "Discard failed upload" })).toHaveLength(1);
    fireEvent.click(discard);
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining("Download a copy first"));
    expect(updateFailedQueuedJournal).not.toHaveBeenCalled();

    vi.mocked(window.confirm).mockReturnValue(true);
    fireEvent.click(discard);
    await waitFor(() => expect(screen.queryByText("Couldn’t upload.", { exact: false })).toBeNull());
    expect(updateFailedQueuedJournal).toHaveBeenCalledWith({ id: "failed", username: "user", action: "discard" });
    expect(screen.getByText("2026-12-07 journal:")).toBeTruthy();
  });

  it("keeps an actionable failed draft if storage rejects deletion", async () => {
    vi.mocked(window.confirm).mockReturnValue(true);
    vi.mocked(updateFailedQueuedJournal).mockRejectedValue(new Error("Storage unavailable"));
    render(<JournalAudioOutbox username="user" />);
    fireEvent.click(await screen.findByRole("button", { name: "Discard failed upload" }));
    expect(await screen.findByText("Couldn’t discard this draft. It’s still on this device.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Download journal draft" })).toBeTruthy();
  });
});


it("dismisses only the save confirmation after six seconds", async () => {
  vi.useFakeTimers();
  vi.mocked(advanceQueuedJournal).mockResolvedValue(true);
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  vi.mocked(getQueuedJournals).mockResolvedValueOnce([pending, failed]).mockResolvedValue([failed]);

  await act(async () => { render(<JournalAudioOutbox username="user" />); });

  expect(screen.getByText("Journal recording saved.")).toBeTruthy();
  await act(async () => { await vi.advanceTimersByTimeAsync(5_999); });
  expect(screen.getByText("Journal recording saved.")).toBeTruthy();
  await act(async () => { await vi.advanceTimersByTimeAsync(1); });
  expect(screen.queryByText("Journal recording saved.")).toBeNull();
  expect(screen.getByRole("button", { name: "Discard failed upload" })).toBeTruthy();
});

it("lets a queued recording resume even when the browser has not reported connectivity", async () => {
  vi.mocked(advanceQueuedJournal).mockResolvedValueOnce(false);
  render(<JournalAudioOutbox username="user" />);
  const resume = await screen.findByRole("button", { name: "Resume upload" });
  expect(advanceQueuedJournal).not.toHaveBeenCalled();
  fireEvent.click(resume);
  await waitFor(() => expect(advanceQueuedJournal).toHaveBeenCalledWith(expect.objectContaining({ draft: pending })));
});

it("aborts a stalled upload and preserves the original audio with a retry", async () => {
  const actual = await vi.importActual<typeof import("../lib/journal-audio-outbox")>("../lib/journal-audio-outbox");
  vi.useFakeTimers();
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  vi.mocked(advanceQueuedJournal).mockImplementationOnce(actual.advanceQueuedJournal);
  vi.mocked(getQueuedJournals).mockResolvedValue([pending]);
  vi.mocked(putQueuedJournal).mockImplementationOnce(async (draft) => {
    vi.mocked(getQueuedJournals).mockResolvedValue([draft]);
  });
  vi.mocked(uploadAsset).mockImplementationOnce((_file, options) => ({
    run: () => new Promise((resolve) => {
      options?.signal?.addEventListener("abort", () => resolve(Left("aborted")), { once: true });
    }),
  }) as ReturnType<typeof uploadAsset>);

  await act(async () => { render(<JournalAudioOutbox username="user" />); });
  expect(screen.getByText(/Uploading audio/)).toBeTruthy();
  await act(async () => { await vi.advanceTimersByTimeAsync(180_000); });
  expect(screen.getByText(/Upload timed out/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Download audio" })).toBeTruthy();
  expect(putQueuedJournal).toHaveBeenCalledWith(expect.objectContaining({ audio: pending.audio }));
});

it("restores the signed-in user’s queued and failed drafts irrespective of the retired preference", async () => {
  localStorage.setItem("checklists:journal-audio-preview:user", "paused");
  render(<JournalAudioOutbox username="user" />);
  expect(await screen.findByRole("button", { name: "Discard failed upload" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Resume upload" })).toBeTruthy();
  expect(getQueuedJournals).toHaveBeenCalledWith("user");
});
