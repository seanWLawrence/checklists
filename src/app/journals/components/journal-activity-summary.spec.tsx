// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { JournalCheckIn } from "../journal.types";
import { JournalActivitySummary } from "./journal-activity-summary";

afterEach(cleanup);

test("uses a single section with compact groups and shows the recorded amounts", () => {
  const { container } = render(<JournalActivitySummary checkIn={JournalCheckIn.decode({
    body: { cardio: "medium" },
    relationships: { friends: "aLot" },
    vices: { scrolling: "some" },
  }).unsafeCoerce()} />);
  const activities = screen.getByRole("group", { name: "Activities" });
  expect(container.querySelectorAll("fieldset")).toHaveLength(1);
  expect(within(activities).getByRole("heading", { name: "Body" })).toBeTruthy();
  expect(within(activities).getByText("Cardio")).toBeTruthy();
  expect(within(activities).getByText("Medium")).toBeTruthy();
  expect(within(activities).getByText("A lot")).toBeTruthy();
  expect(within(activities).getByText("Some")).toBeTruthy();
  expect(within(activities).queryByText("Mind")).toBeNull();
  expect(activities.querySelectorAll(".bg-primary")).toHaveLength(5);
  expect(activities.querySelectorAll(".bg-destructive")).toHaveLength(1);
});

test("uses the same section title when no activities are logged", () => {
  render(<JournalActivitySummary />);
  expect(within(screen.getByRole("group", { name: "Activities" })).getByText("No activities logged.")).toBeTruthy();
});
