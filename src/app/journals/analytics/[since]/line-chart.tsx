"use client";

import { ComposedChart, CartesianGrid, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { LineChartData } from "../../lib/get-line-chart-data.lib";

export type AverageKey = "energyAvg7" | "moodAvg7" | "productivityAvg7";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", timeZone: "UTC",
});
const tooltipDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

export const LineChart: React.FC<{
  data: LineChartData;
  dataKey: string;
  averageKey: AverageKey;
  name: string;
}> = ({ data, dataKey, averageKey, name }) => {
  if (!data.some((row) => typeof row[dataKey as keyof LineChartData[number]] === "number")) {
    return <p className="py-8 text-sm text-muted-foreground">No ratings for this measure yet.</p>;
  }
  return (
    <div className="min-w-0 w-full space-y-2">
      <p className="text-xs text-muted-foreground">Daily ratings and an average over the last 7 recorded check-ins, excluding missing ratings.</p>
      <ResponsiveContainer width="100%" minWidth={0} height={300}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 5 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="dateMilli" type="number" domain={["dataMin", "dataMax"]} scale="time" minTickGap={24} tick={{ fontSize: 10, fill: "var(--chart-label)" }} tickFormatter={(value) => dateFormatter.format(value)} />
          <YAxis width={24} type="number" domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: "var(--chart-label)" }} />
          <ReferenceLine y={3} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
          <Tooltip labelFormatter={(value) => tooltipDateFormatter.format(Number(value))} contentStyle={{ backgroundColor: "var(--chart-tooltip-bg)", borderColor: "var(--chart-tooltip-border)", color: "var(--chart-tooltip-text)", borderRadius: 8 }} itemStyle={{ color: "var(--chart-tooltip-text)" }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line dataKey={dataKey} stroke="var(--muted-foreground)" strokeWidth={0} dot={{ r: 3, fill: "var(--muted-foreground)", strokeWidth: 0 }} name={name} isAnimationActive={false} />
          <Line dataKey={averageKey} stroke="var(--primary)" strokeWidth={2} dot={false} name="Last 7 check-ins avg" isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};
