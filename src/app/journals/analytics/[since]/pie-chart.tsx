"use client";

import { Pie, PieChart as PieChartBase, ResponsiveContainer, Tooltip } from "recharts";
import { colors } from "@/lib/chart-colors";
import type { PieChartData } from "../../lib/get-pie-chart-data.lib";

const RATING_COLORS = [colors.red, colors.orange, colors.gray, colors.emeraldLight, colors.emerald];

export function PieChart({ data }: { data: PieChartData[0] }) {
  const total = data.reduce((sum, entry) => sum + entry.count, 0);
  if (total <= 0) return <p className="py-8 text-sm text-muted-foreground">No ratings yet.</p>;

  const chartData = data.map((entry) => ({
    ...entry,
    label: `Rating ${entry.level}`,
    fill: RATING_COLORS[Number(entry.level) - 1],
  }));

  return (
    <div className="min-w-0 space-y-2">
      <ResponsiveContainer width="100%" height={180} minWidth={0}>
        <PieChartBase>
          <Pie data={chartData} dataKey="count" nameKey="label" cx="50%" cy="50%" innerRadius="55%" outerRadius="80%" stroke="var(--card)" strokeWidth={2} isAnimationActive={false} />
          <Tooltip contentStyle={{ backgroundColor: "var(--chart-tooltip-bg)", borderColor: "var(--chart-tooltip-border)", color: "var(--chart-tooltip-text)", borderRadius: 8 }} />
        </PieChartBase>
      </ResponsiveContainer>
      <ul aria-label="Rating distribution counts" className="space-y-1 text-xs text-muted-foreground">
        {chartData.map((entry) => (
          <li key={entry.level} className="flex items-center justify-between gap-2 rounded-md px-2 py-1">
            <span className="flex items-center gap-2"><svg className="size-2.5 shrink-0" aria-hidden="true" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill={entry.fill} /></svg>{entry.label}</span>
            <span className="tabular-nums">{entry.count} · {Math.round(100 * entry.count / total)}%</span>
          </li>
        ))}
      </ul>
      <p className="text-center text-xs text-muted-foreground">{total} rated entries</p>
    </div>
  );
}
