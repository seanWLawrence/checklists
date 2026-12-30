// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createJournalAction } from "../actions/create-journal.action";
import { updateJournalAction } from "../actions/update-journal.action";
import { Journal } from "../journal.types";
import { putQueuedJournal } from "../lib/journal-audio-storage";
import { downloadJournalFile } from "../lib/download-journal-file";
import { JournalFormClient } from "./journal-form.client";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../actions/create-journal.action", () => ({ createJournalAction: vi.fn() }));
vi.mock("../actions/update-journal.action", () => ({ updateJournalAction: vi.fn() }));
vi.mock("../lib/journal-audio-storage", () => ({ putQueuedJournal: vi.fn() }));
vi.mock("../lib/download-journal-file", () => ({ downloadJournalFile: vi.fn() }));
vi.mock("@/components/submit-button", () => ({
  SubmitButton: ({ children, disabled }: React.PropsWithChildren<{ disabled?: boolean }>) => (
    <button type="submit" disabled={disabled}>{children}</button>
  ),
}));
vi.mock("../[createdAtLocal]/edit/delete-journal-form", () => ({ DeleteJournalForm: () => null }));
vi.mock("./journal-date-input", () => ({
  JournalDateInput: ({ name, defaultValue }: { name: string; defaultValue?: string }) => (
    <input type="date" name={name} defaultValue={defaultValue ?? "2026-12-30"} />
  ),
}));
vi.mock("./journal-form-assets-and-content", () => ({
  JournalFormAssetsAndContent: ({ recordingExtras, recordingImportAction, afterVoice, onRecordedAudioAction }: {
    recordingExtras: React.ReactNode;
    recordingImportAction: React.ReactNode;
    afterVoice: React.ReactNode;
    onRecordedAudioAction?: (file: File, mode: "auto" | "skip") => void;
  }) => (
    <>
      {onRecordedAudioAction
        ? <button type="button" onClick={() => onRecordedAudioAction(
            new File(["generated"], "recorded.m4a", { type: "audio/mp4" }), "skip",
          )}>Finish audio-only recording</button>
        : <p>Synchronous recorder fallback</p>}
      <textarea name="content" defaultValue="Synthetic test journal" />
      {recordingImportAction}
      {recordingExtras}
      {afterVoice}
    </>
  ),
}));

const previous = Journal.decode({
  id: "123e4567-e89b-12d3-a456-426614174000",
  user: { username: "sample" },
  schemaVersion: 2, createdAtLocal: "2026-12-30",
  createdAtIso: "2026-12-30T12:00:00.000Z", updatedAtIso: "2026-12-30T12:00:00.000Z",
  entry: { content: "Existing journal" }, checkIn: {},
}).unsafeCoerce();

beforeEach(() => {
  vi.stubGlobal("indexedDB", {});
  vi.mocked(putQueuedJournal).mockResolvedValue(undefined);
  vi.mocked(createJournalAction).mockResolvedValue({ date: "2026-12-30" });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  localStorage.clear();
});

test("queues an imported M4A with automatic transcription in a new journal without opting in", async () => {
  const { container } = render(<JournalFormClient username="sample" sortedAssets={[]} />);
  expect(screen.getByRole("button", { name: "Import audio to transcribe" })).toBeTruthy();
  expect(screen.queryByText("Try faster audio saves on this device")).toBeNull();
  fireEvent.change(container.querySelector('input[type="file"]')!, {
    target: { files: [new File(["synthetic"], "a.m4a", { type: "" })] },
  });
  expect(screen.getByText("a.m4a")).toBeTruthy();
  expect(screen.getByText("Transcribe after save")).toBeTruthy();
  fireEvent.click(within(screen.getByRole("group", { name: "Mood" })).getByRole("radio", { name: "5 of 5" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(push).toHaveBeenCalledWith("/journals/entries"));
  expect(putQueuedJournal).toHaveBeenCalledWith(expect.objectContaining({
    username: "sample",
    fields: expect.arrayContaining([["createdAtLocal", "2026-12-30"], ["content", "Synthetic test journal"], ["ratingMood", "5"], ["ratingEnergy", "3"], ["ratingProductivity", "3"]]),
    audio: [expect.objectContaining({ file: expect.objectContaining({ type: "audio/mp4" }), transcriptionMode: "auto" })],
  }), true);
  expect(createJournalAction).not.toHaveBeenCalled();
});

test("queues in-app audio-only recording with edit metadata even if the old switch was paused", async () => {
  localStorage.setItem("checklists:journal-audio-preview:sample", "paused");
  render(<JournalFormClient username="sample" sortedAssets={[]} journal={previous} />);
  fireEvent.click(screen.getByRole("button", { name: "Finish audio-only recording" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(push).toHaveBeenCalledWith("/journals/entries"));
  expect(putQueuedJournal).toHaveBeenCalledWith(expect.objectContaining({
    fields: expect.arrayContaining([
      ["existingCreatedAtLocal", "2026-12-30"],
      ["metadata", expect.stringContaining(previous.id)],
    ]),
    audio: [expect.objectContaining({ transcriptionMode: "skip" })],
  }), true);
  expect(updateJournalAction).not.toHaveBeenCalled();
});

test("keeps the recording in the open form and offers a download when IndexedDB cannot write", async () => {
  vi.mocked(putQueuedJournal).mockRejectedValue(new Error("IDB unavailable"));
  render(<JournalFormClient username="sample" sortedAssets={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "Finish audio-only recording" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Couldn’t save on this device");
  fireEvent.click(screen.getByRole("button", { name: "Download audio" }));
  expect(downloadJournalFile).toHaveBeenCalledWith(expect.objectContaining({ name: "recorded.m4a" }));
  expect(push).not.toHaveBeenCalled();
  expect(createJournalAction).not.toHaveBeenCalled();
});

test("keeps the synchronous recorder and ordinary save when IndexedDB is unavailable", async () => {
  vi.stubGlobal("indexedDB", undefined);
  render(<JournalFormClient username="sample" sortedAssets={[]} />);
  expect(screen.getByText("Synchronous recorder fallback")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Import audio to transcribe" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(push).toHaveBeenCalledWith("/journals/2026-12-30"));
  expect(putQueuedJournal).not.toHaveBeenCalled();
});
