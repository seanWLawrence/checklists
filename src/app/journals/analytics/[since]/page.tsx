import { EitherAsync } from "purify-ts/EitherAsync";
import { RadarChart } from "./radar-chart";
import { Heading } from "@/components/heading";
import { cn } from "@/lib/cn";
import { redirect } from "next/navigation";
import { parseSinceRange } from "../../lib/parse-since-range.lib";
import { getJournalLevelsAnalytics } from "../../model/get-journal-levels-analytics.model";
import { LevelChartsTabs } from "./level-charts-tabs";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { SinceFilterForm } from "../../components/since-filter-form";
import {
  getSentimentValenceInfo,
  SENTIMENT_VALENCE_BUCKET_LABELS,
} from "../../lib/get-sentiment-valence-info.lib";
import { SentimentLineChart } from "./sentiment-line-chart";
import { AnalyticsAssistant } from "./analytics-assistant";

function deltaClass(value?: number) {
  return typeof value !== "number" || value === 0 ? "text-muted-foreground" : value > 0 ? "text-link" : "text-destructive";
}

const AnalyticsPage: React.FC<{ params: Promise<{ since: string }> }> = async ({
  params,
}) => {
  const { since: unsafeSince } = await params;

  const page = await EitherAsync(async ({ fromPromise, liftEither }) => {
    const { since, from, to } = await liftEither(parseSinceRange(unsafeSince));

    const { radar, pie, line, ai } = await fromPromise(
      getJournalLevelsAnalytics({ from, to }).run(),
    );
    const averageValenceInfo =
      typeof ai.averageSentimentValence === "number"
        ? getSentimentValenceInfo(ai.averageSentimentValence)
        : undefined;
    const valenceBucketClassNames = {
      veryPositive: getSentimentValenceInfo(0.8).className,
      positive: getSentimentValenceInfo(0.4).className,
      mixed: getSentimentValenceInfo(0).className,
      negative: getSentimentValenceInfo(-0.4).className,
      veryNegative: getSentimentValenceInfo(-0.8).className,
    };

    return (
      <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6">
        <header className="space-y-3">
          <Link href="/journals/entries" className={buttonVariants({ variant: "ghost" })}>
            <ArrowLeft aria-hidden="true" /> Entries
          </Link>
          <div className="space-y-1">
            <Heading level={1}>Journal analytics</Heading>
          </div>
          <Card className="gap-2 px-4">
            <SinceFilterForm from={from} to={to}
              action={async (formData) => {
                "use server";
                const nextFrom = formData.get("from");
                const nextTo = formData.get("to");
                const nextSince = typeof nextFrom === "string" && typeof nextTo === "string"
                  ? `${nextFrom}to${nextTo}`
                  : since;
                redirect(`/journals/analytics/${parseSinceRange(nextSince).isRight() ? nextSince : since}`);
              }} />
          </Card>
        </header>

        <section aria-label="Period overview" className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Card className="min-w-0 gap-1 px-4">
            <p className="text-xs font-medium text-muted-foreground">Entries in range</p>
            <p className="text-2xl font-semibold tabular-nums">{ai.totalEntries}</p>
          </Card>
          <Card className="min-w-0 gap-1 px-4">
            <p className="text-xs font-medium text-muted-foreground">Entries with sentiment</p>
            <p className="text-2xl font-semibold tabular-nums">{ai.analyzedCount}</p>
          </Card>
          <Card className="col-span-2 min-w-0 gap-1 px-4 md:col-span-1">
            <p className="text-xs font-medium text-muted-foreground">Average sentiment</p>
            <p className={`text-xl font-semibold ${averageValenceInfo?.className ?? ""}`} title={averageValenceInfo?.title}>{averageValenceInfo?.label ?? "Not available"}</p>
          </Card>
        </section>

        <section className="space-y-3" aria-labelledby="ratings-heading">
          <Heading level={2} id="ratings-heading">Ratings</Heading>
          <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
            <Card className="min-w-0 gap-3 px-4">
              <Heading level={3}>Ratings overview</Heading>
              <p className="text-xs text-muted-foreground">Compare energy, mood and productivity on a scale of 1–5.</p>
              <RadarChart data={radar} pie={pie} />
            </Card>
            <Card className="min-w-0 gap-3 px-4">
              <Heading level={3}>Sentiment over time</Heading>
              {ai.sentimentTimeline.length === 0 ? (
                <p className="text-sm text-muted-foreground">Not enough sentiment data yet.</p>
              ) : (
                <SentimentLineChart data={ai.sentimentTimeline} />
              )}
            </Card>
          </div>
          <Card className="min-w-0 gap-3 px-4">
            <Heading level={3}>Rating history</Heading>
            <LevelChartsTabs pie={pie} line={line} />
          </Card>
        </section>

        <AnalyticsAssistant since={since} />

        <section className="space-y-3" aria-labelledby="patterns-heading">
          <Heading level={2} id="patterns-heading">Patterns and activities</Heading>
          <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
            <Card className="min-w-0 gap-3 px-4">
              <Heading level={3}>Sentiment breakdown</Heading>
                <div className="space-y-1">

                  <ul className="space-y-2 text-sm">
                    <li className="flex min-w-0 items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2"><span className={valenceBucketClassNames.veryPositive}>{SENTIMENT_VALENCE_BUCKET_LABELS.veryPositive}</span><span className="font-medium tabular-nums">{ai.sentimentValenceBucketCounts.veryPositive}</span></li>
                    <li className="flex min-w-0 items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2"><span className={valenceBucketClassNames.positive}>{SENTIMENT_VALENCE_BUCKET_LABELS.positive}</span><span className="font-medium tabular-nums">{ai.sentimentValenceBucketCounts.positive}</span></li>
                    <li className="flex min-w-0 items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2"><span className={valenceBucketClassNames.mixed}>{SENTIMENT_VALENCE_BUCKET_LABELS.mixed}</span><span className="font-medium tabular-nums">{ai.sentimentValenceBucketCounts.mixed}</span></li>
                    <li className="flex min-w-0 items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2"><span className={valenceBucketClassNames.negative}>{SENTIMENT_VALENCE_BUCKET_LABELS.negative}</span><span className="font-medium tabular-nums">{ai.sentimentValenceBucketCounts.negative}</span></li>
                    <li className="flex min-w-0 items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2"><span className={valenceBucketClassNames.veryNegative}>{SENTIMENT_VALENCE_BUCKET_LABELS.veryNegative}</span><span className="font-medium tabular-nums">{ai.sentimentValenceBucketCounts.veryNegative}</span></li>
                  </ul>
                </div>

            </Card>
            <Card className="min-w-0 gap-3 px-4">
              <Heading level={3}>Top tracked activities</Heading>
              <p className="text-xs text-muted-foreground">Share of all entries in this range.</p>

                  {ai.topActivities.length === 0 ? (
                    <p className="text-muted-foreground">
                      No tracked activities yet.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {ai.topActivities.map((activity) => (
                        <li key={activity.key} className="space-y-1.5">
                          <div className="flex min-w-0 items-baseline justify-between gap-2 text-sm">
                            <div className="min-w-0 break-words"><span className="font-medium">{activity.label}</span><span className="ml-1 text-xs text-muted-foreground">{activity.groupLabel}</span></div>
                            <span className="shrink-0 tabular-nums text-muted-foreground">{activity.count} days · {activity.percentOfEntries}%</span>
                          </div>
                          <progress aria-hidden="true" value={Math.min(100, Math.max(0, activity.percentOfEntries))} max={100} className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary" />
                        </li>
                      ))}
                    </ul>
                  )}
            </Card>
          </div>

            <Card className="min-w-0 gap-3 px-4">
              <Heading level={3}>Activity associations</Heading>
              {ai.activityImpact.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No activity data yet.
                </p>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Δ compares average rating on days with the activity versus days without it. This is an association, not evidence of cause. Days without the activity include entries where it wasn’t recorded.
                  </p>

                  <p className="text-xs text-muted-foreground lg:hidden">Swipe across the table to see all ratings.</p>
                  <div tabIndex={0} role="region" aria-label="Scrollable activity associations table" className="w-full min-w-0 overflow-x-auto overscroll-x-contain rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
                    <table className="w-full min-w-[52rem] text-sm">
                      <thead>
                        <tr className="text-left border-b border-border bg-muted/50 text-xs text-muted-foreground">
                          <th className="py-2 pr-4 whitespace-nowrap">Activity</th>
                          <th className="py-2 pr-4 whitespace-nowrap">Days</th>
                          <th className="py-2 pr-4 whitespace-nowrap">
                            Mood avg
                          </th>
                          <th className="py-2 pr-4 whitespace-nowrap">
                            Mood Δ
                          </th>
                          <th className="py-2 pr-4 whitespace-nowrap">
                            Energy avg
                          </th>
                          <th className="py-2 pr-4 whitespace-nowrap">
                            Energy Δ
                          </th>
                          <th className="py-2 pr-4 whitespace-nowrap">
                            Productivity avg
                          </th>
                          <th className="py-2 pr-4 whitespace-nowrap">
                            Productivity Δ
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {ai.activityImpact.map((activity) => (
                          <tr
                            key={activity.key}
                            className="border-b border-border/70 last:border-b-0"
                          >
                            <td className="py-2 pr-4 whitespace-nowrap">
                              {activity.groupLabel} / {activity.label}
                            </td>
                            <td className="py-2 pr-4 whitespace-nowrap">
                              {activity.count} ({activity.percentOfEntries}%)
                            </td>
                            <td className="py-2 pr-4 whitespace-nowrap">
                              {typeof activity.averageMood === "number"
                                ? activity.averageMood.toFixed(2)
                                : "n/a"}
                            </td>
                            <td className={cn("py-2 pr-4 whitespace-nowrap font-medium tabular-nums", deltaClass(activity.moodDelta))}>
                              {typeof activity.moodDelta === "number"
                                ? `${activity.moodDelta > 0 ? "+" : ""}${activity.moodDelta.toFixed(2)}`
                                : "n/a"}
                            </td>
                            <td className="py-2 pr-4 whitespace-nowrap">
                              {typeof activity.averageEnergy === "number"
                                ? activity.averageEnergy.toFixed(2)
                                : "n/a"}
                            </td>
                            <td className={cn("py-2 pr-4 whitespace-nowrap font-medium tabular-nums", deltaClass(activity.energyDelta))}>
                              {typeof activity.energyDelta === "number"
                                ? `${activity.energyDelta > 0 ? "+" : ""}${activity.energyDelta.toFixed(2)}`
                                : "n/a"}
                            </td>
                            <td className="py-2 pr-4 whitespace-nowrap">
                              {typeof activity.averageProductivity === "number"
                                ? activity.averageProductivity.toFixed(2)
                                : "n/a"}
                            </td>
                            <td className={cn("py-2 pr-4 whitespace-nowrap font-medium tabular-nums", deltaClass(activity.productivityDelta))}>
                              {typeof activity.productivityDelta === "number"
                                ? `${activity.productivityDelta > 0 ? "+" : ""}${activity.productivityDelta.toFixed(2)}`
                                : "n/a"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </Card>

            <Card className="min-w-0 gap-3 px-4">
              <Heading level={3}>Activities associated with higher ratings</Heading>
              <p className="text-xs text-muted-foreground">
                Ranked by positive deltas and frequency; not evidence of cause. Minimum sample size:{" "}
                {ai.minSampleSizeForRanking} days with and without the activity.
              </p>

              {ai.helpfulActivities.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Not enough data for a reliable ranking yet.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {ai.helpfulActivities.map((activity, index) => (
                    <li key={activity.key} className="flex flex-wrap items-start gap-3 rounded-md bg-muted/40 p-3">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-background font-medium tabular-nums">{index + 1}</span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-medium">{activity.label} <span className="text-xs text-muted-foreground">{activity.groupLabel}</span></p>
                        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                          <span>Mood Δ {activity.moodDelta > 0 ? "+" : ""}{activity.moodDelta.toFixed(2)}</span>
                          <span>Energy Δ {activity.energyDelta > 0 ? "+" : ""}{activity.energyDelta.toFixed(2)}</span>
                          <span>Productivity Δ {activity.productivityDelta > 0 ? "+" : ""}{activity.productivityDelta.toFixed(2)}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">{activity.count} days · {activity.percentOfEntries}% · Score {activity.score.toFixed(3)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
        </section>
      </div>
    );
  })
    .mapLeft((error) => {
      return (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Failed to load journal analytics.
          </p>
          <pre className="text-xs text-destructive break-words whitespace-pre-wrap">{String(error)}</pre>
        </div>
      );
    })
    .run();

  return page.extract();
};

export default AnalyticsPage;
