// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { JOURNAL_ACTIVITY_GROUPS } from "../lib/journal-check-in";
import { JournalCheckIn } from "../journal.types";
import { JournalActivityGroup } from "./journal-activity-group";

afterEach(cleanup);

test("single-select toggle group serializes existing form names and exact values", () => {
  const { container } = render(
    <form>
      <JournalActivityGroup group={JOURNAL_ACTIVITY_GROUPS[0]} checkIn={JournalCheckIn.decode({ body: { cardio: "medium" } }).unsafeCoerce()} />
    </form>,
  );
  const form = container.querySelector("form")!;
  const group = screen.getByRole("group", { name: "Cardio" });
  expect(group.classList.contains("w-full")).toBe(true);
  expect(group.classList.contains("md:w-fit")).toBe(true);
  expect(group.parentElement?.parentElement?.classList.contains("grid-cols-[repeat(auto-fill,minmax(min(100%,9.5rem),1fr))]")).toBe(true);
  expect(group.querySelectorAll("input[type=radio]")).toHaveLength(0);
  const cardio = within(group);
  expect(cardio.getByRole("button", { name: "Medium" }).getAttribute("aria-pressed")).toBe("true");
  expect(cardio.getByRole("button", { name: "Medium" }).classList.contains("aria-pressed:bg-primary")).toBe(true);
  const noneButton = cardio.getByRole("button", { name: "None" });
  expect(noneButton.classList.contains("aria-pressed:bg-secondary")).toBe(true);
  expect(noneButton.classList.contains("aria-pressed:bg-primary")).toBe(false);
  for (const button of cardio.getAllByRole("button")) {
    expect(button.classList.contains("transition-none")).toBe(true);
    expect(button.classList.contains("transition-all")).toBe(false);
    expect(button.classList.contains("active:not-aria-[haspopup]:translate-y-0")).toBe(true);
    expect(button.classList.contains("pointer-coarse:h-9")).toBe(true);
  }
  expect(new FormData(form).getAll("bodyCardio")).toEqual(["medium"]);
  expect(new FormData(form).getAll("bodyGoodNutrition")).toEqual([""]);

  for (const [label, value] of [["Some", "some"], ["A lot", "aLot"], ["None", ""]]) {
    const toggle = cardio.getByRole("button", { name: label });
    fireEvent.click(toggle);
    expect(new FormData(form).getAll("bodyCardio")).toEqual([value]);
    expect(group.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
    fireEvent.click(toggle);
    expect(new FormData(form).getAll("bodyCardio")).toEqual([value]);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
  }
});

test("arrow keys move focus within the group and selection leaves other activities unchanged", () => {
  const { container } = render(<form><JournalActivityGroup group={JOURNAL_ACTIVITY_GROUPS[0]} /></form>);
  const form = container.querySelector("form")!;
  const cardio = within(screen.getByRole("group", { name: "Cardio" }));
  const none = cardio.getByRole("button", { name: "None" });
  none.focus();
  fireEvent.keyDown(none, { key: "ArrowRight", code: "ArrowRight" });
  const some = cardio.getByRole("button", { name: "Some" });
  expect(document.activeElement).toBe(some);
  expect(new FormData(form).getAll("bodyCardio")).toEqual([""]);
  fireEvent.click(some);
  expect(some.getAttribute("aria-pressed")).toBe("true");
  expect(new FormData(form).getAll("bodyCardio")).toEqual(["some"]);
  expect(new FormData(form).getAll("bodyGoodNutrition")).toEqual([""]);
});
