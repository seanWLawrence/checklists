// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { JOURNAL_ACTIVITY_GROUPS } from "../lib/journal-check-in";
import { JournalCheckIn } from "../journal.types";
import { JournalActivityGroup } from "./journal-activity-group";

afterEach(cleanup);

test("native form payload preserves existing activity names and exact values", () => {
  const { container } = render(
    <form>
      <JournalActivityGroup group={JOURNAL_ACTIVITY_GROUPS[0]} checkIn={JournalCheckIn.decode({ body: { cardio: "medium" } }).unsafeCoerce()} />
    </form>,
  );
  const form = container.querySelector("form")!;
  const group = screen.getByRole("radiogroup", { name: "Cardio" });
  expect(group.classList.contains("[&_input[type=radio]]:sr-only")).toBe(true);
  expect(group.classList.contains("w-fit")).toBe(true);
  expect(group.classList.contains("inline-flex")).toBe(true);
  expect(group.querySelector("[role=radio]")?.classList.contains("px-2")).toBe(true);
  expect(group.querySelector("[role=radio]")?.classList.contains("first-of-type:rounded-l-md")).toBe(true);
  expect(group.querySelectorAll(":scope > input[type=radio]")).toHaveLength(4);
  const cardio = within(group);
  expect(cardio.getByRole("radio", { name: "Medium" }).getAttribute("aria-checked")).toBe("true");
  expect(new FormData(form).getAll("bodyCardio")).toEqual(["medium"]);
  expect(new FormData(form).getAll("bodyGoodNutrition")).toEqual([""]);

  for (const [label, value] of [["Some", "some"], ["A lot", "aLot"], ["None", ""]]) {
    fireEvent.click(cardio.getByRole("radio", { name: label }));
    expect(new FormData(form).getAll("bodyCardio")).toEqual([value]);
  }
});

test("arrow keys select the next segment without changing another activity", () => {
  const { container } = render(<form><JournalActivityGroup group={JOURNAL_ACTIVITY_GROUPS[0]} /></form>);
  const form = container.querySelector("form")!;
  const cardio = within(screen.getByRole("radiogroup", { name: "Cardio" }));
  const none = cardio.getByRole("radio", { name: "None" });
  none.focus();
  fireEvent.keyDown(none, { key: "ArrowRight", code: "ArrowRight" });
  expect(cardio.getByRole("radio", { name: "Some" }).getAttribute("aria-checked")).toBe("true");
  expect(new FormData(form).getAll("bodyCardio")).toEqual(["some"]);
  expect(new FormData(form).getAll("bodyGoodNutrition")).toEqual([""]);
});
