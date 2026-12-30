// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AudioRecorderInput } from "./audio-recorder-input";

class FakeRecorder {
  static isTypeSupported() { return true; }
  mimeType = "audio/mp4";
  state = "inactive";
  ondataavailable?: (event: { data: Blob }) => void;
  onstop?: () => void;
  onpause?: () => void;
  onresume?: () => void;
  start() { this.state = "recording"; }
  pause() { this.state = "paused"; this.onpause?.(); }
  resume() { this.state = "recording"; this.onresume?.(); }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["synthetic"], { type: "audio/mp4" }) });
    this.onstop?.();
  }
}

beforeEach(() => {
  if (!HTMLElement.prototype.scrollIntoView) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { value: () => {}, configurable: true });
  if (!HTMLElement.prototype.getAnimations) Object.defineProperty(HTMLElement.prototype, "getAnimations", { value: () => [], configurable: true });
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }) }, configurable: true });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("shows the common recording and import actions, while keeping record-only and add-files in the menu", async () => {
  const onChange = vi.fn();
  const onAddFiles = vi.fn();
  render(<AudioRecorderInput prominent compactActions={{ importAction: <button>Import audio</button>, onAddFiles }} onChangeAction={onChange} />);
  expect(screen.getByRole("button", { name: "Record + transcribe" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Import audio" })).toBeTruthy();
  expect(screen.queryByText("Record only")).toBeNull();
  expect(screen.queryByText("Add files")).toBeNull();
  const more = screen.getByRole("button", { name: "More recording and attachment actions" });
  fireEvent.click(more);
  fireEvent.click(await screen.findByText("Add files"));
  expect(onAddFiles).toHaveBeenCalledOnce();
  await waitFor(() => expect(more.getAttribute("aria-expanded")).toBe("false"));
  fireEvent.click(more);
  fireEvent.click(await screen.findByText("Record only"));
  fireEvent.click(await screen.findByRole("button", { name: "Pause" }));
  fireEvent.click(await screen.findByRole("button", { name: "Resume" }));
  fireEvent.click(await screen.findByRole("button", { name: "Finish" }));
  await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ type: "audio/mp4" }), { transcriptionMode: "skip" }));
  fireEvent.click(await screen.findByRole("button", { name: "Record + transcribe" }));
  fireEvent.click(await screen.findByRole("button", { name: "Finish" }));
  await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ type: "audio/mp4" }), { transcriptionMode: "auto" }));
});

test("keeps import and attachments accessible without microphone support", async () => {
  Object.defineProperty(navigator, "mediaDevices", { value: undefined, configurable: true });
  const onAddFiles = vi.fn();
  render(<AudioRecorderInput compactActions={{ importAction: <button>Import audio</button>, onAddFiles }} onChangeAction={vi.fn()} />);
  expect(screen.queryByRole("button", { name: "Record + transcribe" })).toBeNull();
  expect(screen.getByRole("button", { name: "Import audio" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "More recording and attachment actions" }));
  fireEvent.click(await screen.findByText("Add files"));
  expect(onAddFiles).toHaveBeenCalledOnce();
});
