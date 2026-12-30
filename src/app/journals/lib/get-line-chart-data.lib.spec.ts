import { expect, test } from "vitest";
import { getLineChartData } from "./get-line-chart-data.lib";
import { Journal } from "../journal.types";

test("historical ratings remain on their journal date after edits", () => {
  const entries = [
    { createdAtLocal: "2026-12-03", updatedAtIso: "2026-12-30T18:00:00Z", mood: 4 },
    { createdAtLocal: "2026-12-10", updatedAtIso: "2026-12-10T18:00:00Z", mood: 2 },
  ].map(({ createdAtLocal, updatedAtIso, mood }) => Journal.decode({
    id: "123e4567-e89b-12d3-a456-426614174000",
    user: { username: "sample" }, schemaVersion: 2,
    createdAtLocal, createdAtIso: `${createdAtLocal}T12:00:00Z`, updatedAtIso,
    entry: { content: "Synthetic journal" }, checkIn: { ratings: { mood } },
  }).unsafeCoerce());
  const result = getLineChartData(entries);
  expect(result.map((row) => row.dateMilli)).toEqual([Date.parse("2026-12-03"), Date.parse("2026-12-10")]);
  expect(result.map((row) => row.moodAvg7)).toEqual([4, 3]);
});
