"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/button";
import { PieChart } from "./pie-chart";
import { AverageKey } from "./line-chart";
import { LineChartData } from "../../lib/get-line-chart-data.lib";
import { PieChartData } from "../../lib/get-pie-chart-data.lib";

type RatingKey = "energy" | "mood" | "productivity";

type RatingTab = {
  key: RatingKey;
  averageKey: AverageKey;
  name: string;
};

const RATING_TABS: RatingTab[] = [
  {
    key: "energy",
    averageKey: "energyAvg7",
    name: "Energy",
  },
  {
    key: "mood",
    averageKey: "moodAvg7",
    name: "Mood",
  },
  {
    key: "productivity",
    averageKey: "productivityAvg7",
    name: "Productivity",
  },
];

const LineChart = dynamic(
  () => import("./line-chart").then((mod) => mod.LineChart),
  { ssr: false, loading: () => <div className="h-[300px] animate-pulse rounded-lg bg-muted/50 motion-reduce:animate-none" /> },
);

export const LevelChartsTabs: React.FC<{
  pie: PieChartData;
  line: LineChartData;
}> = ({ pie, line }) => {
  const [selectedKey, setSelectedKey] = useState<RatingKey>("energy");

  const selectedTab = useMemo(() => {
    return RATING_TABS.find((tab) => tab.key === selectedKey) ?? RATING_TABS[0];
  }, [selectedKey]);

  const pieData = useMemo(() => {
    return pie.find((set) => set[0]?.name === selectedTab.name);
  }, [pie, selectedTab.name]);

  return (
    <div className="min-w-0 w-full space-y-4">
      <div role="group" aria-label="Rating to display" className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-muted p-1">
        {RATING_TABS.map((tab) => {
          const isActive = tab.key === selectedKey;
          return (
            <Button
              key={tab.key}
              type="button"
              variant={isActive ? "primary" : "ghost"}
              aria-pressed={isActive}
              onClick={() => setSelectedKey(tab.key)}
            >
              {tab.name}
            </Button>
          );
        })}
      </div>

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(14rem,0.8fr)_minmax(0,1.6fr)] xl:items-start">
        <div className="min-w-0 space-y-2">
          <h4 className="text-sm font-medium">Rating distribution</h4>
          {pieData ? <PieChart data={pieData} /> : <p className="text-sm text-muted-foreground">No ratings yet.</p>}
        </div>
        <div className="min-w-0 space-y-2">
          <h4 className="text-sm font-medium">Trend</h4>

        <LineChart
          data={line}
          dataKey={selectedTab.key}
          averageKey={selectedTab.averageKey}
          name={selectedTab.name}
        />
        </div>
      </div>
    </div>
  );
};
