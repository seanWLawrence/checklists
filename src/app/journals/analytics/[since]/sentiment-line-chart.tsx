"use client";

import { CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type SentimentLineData = Array<{ dateMilli: number; valence: number; valenceAvg7: number | undefined }>;

const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const tooltipDateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export const SentimentLineChart: React.FC<{ data: SentimentLineData }> = ({ data }) => (
  <div className="w-full min-w-0 space-y-2">
    <p className="text-xs text-muted-foreground">Estimated sentiment, from negative (−1) to positive (+1), for analyzed entries.</p>
    <ResponsiveContainer width="100%" minWidth={0} height={260}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 5 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
        <XAxis dataKey="dateMilli" type="number" domain={["dataMin", "dataMax"]} scale="time" minTickGap={24} tick={{ fontSize: 10, fill: "var(--chart-label)" }} tickFormatter={(value) => dateFormatter.format(value)} />
        <YAxis width={32} type="number" domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]} tickFormatter={(value) => value > 0 ? `+${value}` : String(value)} tick={{ fontSize: 10, fill: "var(--chart-label)" }} />
        <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
        <Tooltip labelFormatter={(value) => tooltipDateFormatter.format(Number(value))} contentStyle={{ backgroundColor: "var(--chart-tooltip-bg)", borderColor: "var(--chart-tooltip-border)", color: "var(--chart-tooltip-text)", borderRadius: 8 }} itemStyle={{ color: "var(--chart-tooltip-text)" }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Line dataKey="valence" stroke="var(--muted-foreground)" strokeWidth={0} dot={{ r: 3, fill: "var(--muted-foreground)", strokeWidth: 0 }} name="Sentiment" isAnimationActive={false} />
        <Line dataKey="valenceAvg7" stroke="var(--primary)" strokeWidth={2} dot={false} name="Last 7 analyzed avg" isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  </div>
);
