// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { JournalAudioAssetRow } from "./journal-audio-asset-row";
import type { AssetItemWithPreview } from "@/components/assets/asset.types";

const asset: AssetItemWithPreview = {
  variant: "audio", caption: "Voice memo", filename: "example.m4a", previewUrl: "https://example.com/example.m4a", fileSizeBytes: 22000000,
};

beforeEach(() => {
  if (!HTMLElement.prototype.scrollIntoView) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { value: () => {}, configurable: true });
  if (!HTMLElement.prototype.getAnimations) Object.defineProperty(HTMLElement.prototype, "getAnimations", { value: () => [], configurable: true });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

test("keeps playback visible and puts infrequent actions in the recording menu", async () => {
  const rename = vi.fn();
  const transcribe = vi.fn();
  const { container } = render(<JournalAudioAssetRow asset={asset} fileSize="22 MB" transcribeStatus="done" onCaptionChangeAction={rename} onTranscribeAction={transcribe} onRemoveAction={vi.fn()} />);
  expect(container.querySelector("audio source")?.getAttribute("src")).toBe(asset.previewUrl);
  expect(screen.getByText("Transcribed")).toBeTruthy();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByText("Transcribe again")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Actions for Voice memo" }));
  const download = await screen.findByText("Download (22 MB)");
  expect(download.closest("a")?.getAttribute("href")).toBe(asset.previewUrl);
  expect(download.closest("a")?.getAttribute("download")).toBe(asset.filename);
  expect(screen.getByText("Transcribe again")).toBeTruthy();
  fireEvent.click(screen.getByText("Rename"));
  const input = await screen.findByRole("textbox", { name: "Recording caption" });
  fireEvent.change(input, { target: { value: "New caption" } });
  expect(rename).toHaveBeenCalledWith("New caption");
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  expect(screen.queryByRole("textbox")).toBeNull();
});

test("keeps new transcription and retry one tap away", () => {
  const transcribe = vi.fn();
  const {rerender} = render(<JournalAudioAssetRow asset={asset} onTranscribeAction={transcribe} />);
  fireEvent.click(screen.getByRole("button", { name: "Transcribe" }));
  rerender(<JournalAudioAssetRow asset={asset} transcribeStatus="error" onTranscribeAction={transcribe} />);
  fireEvent.click(screen.getByRole("button", { name: "Retry transcription" }));
  expect(transcribe).toHaveBeenCalledTimes(2);
});

test("requires confirmation before removing saved audio", async () => {
  const remove = vi.fn();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<JournalAudioAssetRow asset={asset} onRemoveAction={remove} />);
  fireEvent.click(screen.getByRole("button", { name: "Actions for Voice memo" }));
  fireEvent.click(await screen.findByText("Remove"));
  expect(confirm).toHaveBeenCalledWith("Remove this recording?");
  expect(remove).not.toHaveBeenCalled();
});
