// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { JournalVoiceActions } from "./journal-voice-actions";

beforeEach(() => {
  if (!HTMLElement.prototype.scrollIntoView) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { value: () => {}, configurable: true });
  if (!HTMLElement.prototype.getAnimations) Object.defineProperty(HTMLElement.prototype, "getAnimations", { value: () => [], configurable: true });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

test("opens technical details only from the overflow menu, preserving raw transcript and metadata", async () => {
  // jsdom does not implement the browser's modal API in every version.
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { value: function (this: HTMLDialogElement) { this.open = true; }, configurable: true });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { value: function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event("close")); }, configurable: true });
  const { container } = render(<JournalVoiceActions editUrl="/journals/2026-12-30/edit" technicalDetails={<><p>Raw transcript</p><p>Asset metadata</p></>} />);
  expect(container.querySelector("dialog")?.open).toBe(false);
  const more = screen.getByRole("button", { name: "More voice and attachment actions" });
  fireEvent.click(more);
  fireEvent.click(await screen.findByText("Technical details", { selector: "[role=menuitem]" }));
  const dialog = await screen.findByRole("dialog", { name: "Technical details" });
  expect(within(dialog).getByText("Raw transcript")).toBeTruthy();
  expect(within(dialog).getByText("Asset metadata")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Close technical details" }));
  await waitFor(() => expect(container.querySelector("dialog")?.open).toBe(false));
});

test("omits the technical menu when there are no technical details", () => {
  render(<JournalVoiceActions editUrl="/journals/2026-12-30/edit" />);
  expect(screen.queryByRole("button", { name: "More voice and attachment actions" })).toBeNull();
  expect(screen.getByRole("link", { name: "Import" }).getAttribute("href")).toContain("focus=import");
});
