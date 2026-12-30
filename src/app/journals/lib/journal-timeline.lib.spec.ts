import { describe, expect, it } from "vitest";
import { getTimelinePage, getTimelinePreview, TIMELINE_PAGE_SIZE } from "./journal-timeline.lib";
import type { CreatedAtLocal } from "../journal.types";

describe("Journal timeline", () => {
  const dates: CreatedAtLocal[] = [...Array.from({ length: 30 }, (_, index) => `2026-01-${String(index + 1).padStart(2, "0")}` as CreatedAtLocal), "2025-12-31", "2026-01-30"];
  it("sorts newest first, deduplicates, and limits preview body reads", () => {
    const result = getTimelinePage({ dates, year: "2026" });
    expect(result.total).toBe(30);
    expect(result.years).toEqual(["2026", "2025"]);
    expect(result.visibleDates).toHaveLength(TIMELINE_PAGE_SIZE);
    expect(result.visibleDates[0]).toBe("2026-01-30");
    expect(result.pageCount).toBe(2);
  });
  it("keeps the selected entry and older years reachable", () => {
    expect(getTimelinePage({ dates, year: "2026", selectedDate: "2026-01-02" }).currentPage).toBe(2);
    expect(getTimelinePage({ dates, year: "2025", page: "500" }).visibleDates).toEqual(["2025-12-31"]);
    expect(getTimelinePage({ dates, page: "-2" }).currentPage).toBe(1);
  });
  it("has no fake excerpt for an unavailable journal", () => {
    expect(getTimelinePreview(undefined)).toBeUndefined();
  });
});
