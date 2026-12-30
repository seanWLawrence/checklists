// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Journal } from "../../journal.types";
import { deleteJournalAction } from "../../actions/delete-journal.action";
import { DeleteJournalForm } from "./delete-journal-form";

vi.mock("../../actions/delete-journal.action", () => ({ deleteJournalAction: vi.fn() }));

const journal = Journal.decode({
  id: "123e4567-e89b-12d3-a456-426614174000",
  user: { username: "sample" },
  schemaVersion: 2, createdAtLocal: "2026-12-30",
  createdAtIso: "2026-12-30T12:00:00.000Z", updatedAtIso: "2026-12-30T12:00:00.000Z",
  entry: { content: "Existing journal" }, checkIn: {},
}).unsafeCoerce();

beforeEach(() => {
  // jsdom lacks these browser methods used by the menu's focus and motion logic.
  if (!HTMLElement.prototype.scrollIntoView) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { value: () => {}, configurable: true });
  if (!HTMLElement.prototype.getAnimations) Object.defineProperty(HTMLElement.prototype, "getAnimations", { value: () => [], configurable: true });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

it("uses a destructive dropdown item but never deletes without confirmation", async () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<DeleteJournalForm journal={journal} />);
  const trigger = screen.getByRole("button", { name: "Journal options" });
  fireEvent.click(trigger);
  const item = await screen.findByText("Delete");
  expect(item.getAttribute("role")).toBe("menuitem");
  expect(item.hasAttribute("data-destructive")).toBe(true);
  fireEvent.click(item);
  await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
  expect(deleteJournalAction).not.toHaveBeenCalled();
  await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("false"));
  confirm.mockReturnValue(true);
  vi.mocked(deleteJournalAction).mockResolvedValue("conflict");
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByText("Delete"));
  await screen.findByRole("alert");
  expect(deleteJournalAction).toHaveBeenCalledOnce();
  expect(vi.mocked(deleteJournalAction).mock.calls[0][0].get("createdAtLocal")).toBe("2026-12-30");
});
