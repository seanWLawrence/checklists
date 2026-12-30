// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Right } from "purify-ts/Either";
import { JournalTimeline } from "./journal-timeline.server";
import { loadJournalDates, loadJournalEntry } from "./journal-timeline-data.server";
import { Journal, type CreatedAtLocal } from "../journal.types";

vi.mock("./journal-timeline-data.server", () => ({ loadJournalDates: vi.fn(), loadJournalEntry: vi.fn() }));
vi.mock("../model/get-created-at-locals-for-year.model", () => ({ getCreatedAtLocalsForYear: vi.fn() }));

afterEach(() => { cleanup(); vi.resetAllMocks(); });

test("pages through all years with accessible visual ratings and no year picker", async () => {
  const dates = [...Array.from({ length: 15 }, (_, i) => `2026-01-${String(i+1).padStart(2, "0")}`), "2025-12-31"] as CreatedAtLocal[];
  vi.mocked(loadJournalDates).mockResolvedValue(Right(dates));
  vi.mocked(loadJournalEntry).mockImplementation(async (date) => Right(Journal.decode({
    id: "123e4567-e89b-12d3-a456-426614174000", user: { username: "sample" },
    schemaVersion: 2, createdAtLocal: date, createdAtIso: "2026-12-30T01:00:00.000Z",
    updatedAtIso: "2026-12-30T01:00:00.000Z", entry: { content: "A positive day" },
    checkIn: { ratings: { mood: 3 } },
  }).unsafeCoerce()));
  render(await JournalTimeline({ page: "1" }));
  expect(loadJournalEntry).toHaveBeenCalledTimes(15);
  expect(screen.queryByRole("combobox")).toBeNull();
  expect(screen.getByRole("button", { name: "Search" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Today" }).getAttribute("href")).toBe("/journals");
  expect(screen.getAllByLabelText("Mood: 3 of 5")).toHaveLength(15);
  expect(screen.getByRole("link", { name: "Older" }).getAttribute("href")).toBe("/journals/entries?page=2");
  cleanup();
  render(await JournalTimeline({ page: "2" }));
  expect(screen.getByRole("link", { name: /December 31, 2025/ })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Newer" }).getAttribute("href")).toBe("/journals/entries");
});
