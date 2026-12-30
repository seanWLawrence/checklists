import type { RadarChartData } from "../../journal.types";
import type { PieChartData } from "../../lib/get-pie-chart-data.lib";

export function RadarChart({ data, pie }: { data: RadarChartData; pie: PieChartData }) {
  return (
    <div className="space-y-4">
      {data.map((row) => {
        const count = pie.find((set) => set[0]?.name === row.name)?.reduce((sum, entry) => sum + entry.count, 0) ?? 0;
        const hasRatings = count > 0 && Number.isFinite(row.average);
        return (
          <div key={row.name} className="space-y-2">
            <div className="flex min-w-0 items-baseline justify-between gap-2">
              <p className="text-sm font-medium">{row.name}</p>
              <p className="text-sm font-semibold tabular-nums">{hasRatings ? `${row.average.toFixed(2)} / 5` : "Not rated"}</p>
            </div>
            <progress aria-hidden="true" value={hasRatings ? row.average : 0} max={5} className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary" />
            <p className="text-xs text-muted-foreground">{count} {count === 1 ? "rating" : "ratings"}</p>
            {hasRatings && (
              <dl className="grid grid-cols-2 gap-2 rounded-md bg-muted/40 p-2 text-xs tabular-nums">
                <div><dt className="text-muted-foreground">Median</dt><dd>{Number.isFinite(row.median) ? row.median : "n/a"}</dd></div>
                <div><dt className="text-muted-foreground">Mode</dt><dd>{Number.isFinite(row.mode) ? row.mode : "n/a"}</dd></div>
                <div><dt className="text-muted-foreground">20th percentile</dt><dd>{Number.isFinite(row.twentiethPercentile) ? row.twentiethPercentile : "n/a"}</dd></div>
                <div><dt className="text-muted-foreground">80th percentile</dt><dd>{Number.isFinite(row.eightiethPercentile) ? row.eightiethPercentile : "n/a"}</dd></div>
              </dl>
            )}
          </div>
        );
      })}
      {data.length === 0 && <p className="text-sm text-muted-foreground">No ratings yet.</p>}
    </div>
  );
}
