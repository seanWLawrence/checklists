// @vitest-environment jsdom

import Link from "next/link";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createJournalAction } from "../actions/create-journal.action";
import { JournalFormClient } from "./journal-form.client";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("../actions/create-journal.action", () => ({ createJournalAction: vi.fn() }));
vi.mock("../actions/update-journal.action", () => ({ updateJournalAction: vi.fn() }));
vi.mock("../[createdAtLocal]/edit/delete-journal-form", () => ({ DeleteJournalForm: () => null }));
vi.mock("./journal-form-assets-and-content", () => ({
  JournalFormAssetsAndContent: ({ afterVoice }: { afterVoice: React.ReactNode }) => <>{afterVoice}<textarea aria-label="Journal text" name="content" /></>,
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it("preserves unsaved text and avoids a GET form submission if a save conflicts", async () => {
  vi.mocked(createJournalAction).mockResolvedValue("conflict");
  render(<JournalFormClient username="example" sortedAssets={[]} />);
  const textArea = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Journal text" });
  expect(textArea.form?.method).toBe("post");
  fireEvent.change(textArea, { target: { value: "Keep my edits" } });
  fireEvent.submit(textArea.form!);
  await screen.findByRole("alert");
  expect(textArea.value).toBe("Keep my edits");
  expect(vi.mocked(createJournalAction).mock.calls[0]?.[0].get("content")).toBe("Keep my edits");
  expect(router.push).not.toHaveBeenCalled();
});

it("navigates to the saved journal on success", async () => {
  vi.mocked(createJournalAction).mockResolvedValue({ date: "2026-12-20" });
  render(<JournalFormClient username="example" sortedAssets={[]} />);
  const textArea = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Journal text" });
  fireEvent.submit(textArea.form!);
  await waitFor(() => expect(router.push).toHaveBeenCalledWith("/journals/2026-12-20"));
});


it("submits clicked and untouched ratings under the original form names", async () => {
  vi.mocked(createJournalAction).mockResolvedValue({ date: "2026-12-20" });
  render(<JournalFormClient username="example" sortedAssets={[]} />);
  const mood = within(screen.getByRole("group", { name: "Mood" }));
  expect(mood.getByRole<HTMLInputElement>("radio", { name: "3 of 5" }).checked).toBe(true);
  fireEvent.click(mood.getByRole("radio", { name: "5 of 5" }));
  const textArea = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Journal text" });
  fireEvent.submit(textArea.form!);
  await waitFor(() => expect(router.push).toHaveBeenCalledWith("/journals/2026-12-20"));
  const data = vi.mocked(createJournalAction).mock.calls[0]?.[0];
  expect(data?.getAll("ratingMood")).toEqual(["5"]);
  expect(data?.getAll("ratingEnergy")).toEqual(["3"]);
  expect(data?.getAll("ratingProductivity")).toEqual(["3"]);
});


it("submits the selected activity segment with unchanged form values", async () => {
  vi.mocked(createJournalAction).mockResolvedValue({ date: "2026-12-20" });
  render(<JournalFormClient username="example" sortedAssets={[]} />);
  const cardio = within(screen.getByRole("group", { name: "Cardio" }));
  fireEvent.click(cardio.getByRole("button", { name: "A lot" }));
  const textArea = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Journal text" });
  fireEvent.submit(textArea.form!);
  await waitFor(() => expect(router.push).toHaveBeenCalledWith("/journals/2026-12-20"));
  const data = vi.mocked(createJournalAction).mock.calls[0]?.[0];
  expect(data?.getAll("bodyCardio")).toEqual(["aLot"]);
  expect(data?.getAll("bodyGoodNutrition")).toEqual([""]);
});

it("warns before clicking away from an unsaved entry in the timeline", () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  try {
    render(<><Link href="/journals/2026-12-19">Earlier entry</Link><JournalFormClient username="example" sortedAssets={[]} /></>);
    fireEvent.change(screen.getByRole("textbox", { name: "Journal text" }), { target: { value: "Unsaved thought" } });
    expect(fireEvent.click(screen.getByRole("link", { name: "Earlier entry" }))).toBe(false);
    expect(confirm).toHaveBeenCalledOnce();
  } finally {
    confirm.mockRestore();
  }
});

it("keeps the sticky footer edge to edge on mobile with a standard Save button", () => {
  render(<JournalFormClient username="example" sortedAssets={[]} />);
  expect(screen.queryByRole("navigation", { name: "Jump to section" })).toBeNull();
  const save = screen.getByRole("button", { name: "Save" });
  expect(save.classList.contains("w-full")).toBe(false);
  expect(save.classList.contains("h-7")).toBe(true);
  expect(save.classList.contains("px-2")).toBe(true);
  const footer = save.closest('[data-slot="journal-save-footer"]');
  expect(footer?.classList.contains("sticky")).toBe(true);
  expect(footer?.classList.contains("-mx-5")).toBe(true);
  expect(footer?.classList.contains("lg:mx-0")).toBe(true);
  expect(footer?.classList.contains("rounded-lg")).toBe(false);
  expect(footer?.classList.contains("justify-end")).toBe(true);
  expect(save.classList.contains("min-w-24")).toBe(false);
});

it("groups optional activity controls under flat, named headings", () => {
  render(<JournalFormClient username="example" sortedAssets={[]} />);
  const activities = screen.getByRole("group", { name: "Activities" });
  const checkIn = screen.getByRole("group", { name: "Daily check-in" });
  expect(activities.querySelector("legend")?.classList.contains("sr-only")).toBe(true);
  expect(checkIn.querySelector("legend")?.classList.contains("sr-only")).toBe(true);
  expect(activities.parentElement?.classList.contains("bg-card")).toBe(false);
  expect(checkIn.parentElement?.classList.contains("bg-card")).toBe(false);
  const body = within(activities).getByRole("group", { name: "Body" });
  expect(body.parentElement?.getAttribute("data-slot")).toBe("journal-activity-category");
  expect(body.parentElement?.classList.contains("bg-card")).toBe(false);
  expect(within(activities).getByRole("group", { name: "Cardio" })).toBeTruthy();
});
