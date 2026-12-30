// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { EitherAsync } from "purify-ts/EitherAsync";
import AnalyticsPage from "./page";
import type { JournalAiAnalytics } from "../../lib/get-journal-ai-analytics.lib";

const { analyticsSpy } = vi.hoisted(() => ({ analyticsSpy: vi.fn() }));
vi.mock("../../model/get-journal-levels-analytics.model", () => ({
  getJournalLevelsAnalytics: analyticsSpy,
}));
vi.mock("./radar-chart", () => ({ RadarChart: () => <div>Radar chart</div> }));
vi.mock("./sentiment-line-chart", () => ({ SentimentLineChart: () => <div>Sentiment chart</div> }));
vi.mock("./level-charts-tabs", () => ({ LevelChartsTabs: () => <div>Rating charts</div> }));
vi.mock("./analytics-assistant", () => ({ AnalyticsAssistant: () => <button type="button">Summarize this period</button> }));

afterEach(() => { cleanup(); analyticsSpy.mockReset(); });

test("renders the analytics route from the requested range with readable controls and existing data", async () => {
  const ai: JournalAiAnalytics = {
    totalEntries: 3,
    analyzedCount: 2,
    averageSentimentValence: 0.4,
    sentimentLabelCounts: { negative: 0, mixed: 0, neutral: 0, positive: 2 },
    sentimentValenceBucketCounts: { veryNegative: 0, negative: 0, mixed: 0, positive: 2, veryPositive: 0 },
    sentimentTimeline: [{ dateMilli: 1798675200000, valence: 0.4, valenceAvg7: 0.4 }],
    topActivities: [{ key: "reading", label: "Reading", groupLabel: "Interests", count: 2, percentOfEntries: 67 }],
    activityImpact: [],
    helpfulActivities: [],
    minSampleSizeForRanking: 3,
  };
  analyticsSpy.mockReturnValue(EitherAsync(async () => ({ ai, radar: [], pie: [], line: [] })));
  render(await AnalyticsPage({ params: Promise.resolve({ since: "2026-12-01to2026-12-30" }) }));
  expect(analyticsSpy).toHaveBeenCalledWith({ from: "2026-12-01", to: "2026-12-30" });
  expect(screen.getByRole("heading", { name: "Journal analytics" })).toBeTruthy();
  expect(screen.getByLabelText<HTMLInputElement>("From").value).toBe("2026-12-01");
  expect(screen.getByLabelText<HTMLInputElement>("To").value).toBe("2026-12-30");
  expect(screen.getByRole("link", { name: "Entries" }).getAttribute("href")).toBe("/journals/entries");
  expect(screen.getByText("Reading")).toBeTruthy();
  expect(screen.getByText("No activity data yet.")).toBeTruthy();
  expect(screen.getByText("Not enough data for a reliable ranking yet.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Summarize this period" })).toBeTruthy();
});
