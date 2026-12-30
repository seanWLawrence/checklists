import Link from "next/link";
import { prettyDate } from "../lib/pretty-date.lib";
import { normalizeJournalContent } from "../lib/get-journal-embedding-input.lib";
import { JournalSemanticMatch } from "../lib/search-journals-semantic.lib";

const getPreview = (content: string): string => {
  const normalized = normalizeJournalContent(content).replace(/\s+/g, " ");
  if (normalized.length <= 180) {
    return normalized;
  }

  return `${normalized.slice(0, 180).trim()}...`;
};

const getMatchPercentFromDistance = (distance?: number): number | undefined => {
  if (typeof distance !== "number" || !Number.isFinite(distance)) {
    return undefined;
  }

  const confidence = Math.max(0, Math.min(1, 1 - distance / 2));
  return Math.round(confidence * 100);
};

const getConfidenceInfo = (
  distance?: number,
): { label: string; className: string; title: string } => {
  const percent = getMatchPercentFromDistance(distance);
  if (typeof percent !== "number") {
    return {
      label: "Unknown",
      className: "text-zinc-500",
      title: "Confidence is unavailable for this result.",
    };
  }

  if (percent >= 70) {
    return {
      label: "Strong",
      className: "text-emerald-700 dark:text-emerald-400",
      title: `Strong match: ${percent}% confidence (distance ${distance?.toFixed(4)})`,
    };
  }

  if (percent >= 45) {
    return {
      label: "Fair",
      className: "text-amber-600 dark:text-amber-400",
      title: `Fair match: ${percent}% confidence (distance ${distance?.toFixed(4)})`,
    };
  }

  return {
    label: "Weak",
    className: "text-rose-700 dark:text-rose-400",
    title: `Weak match: ${percent}% confidence (distance ${distance?.toFixed(4)})`,
  };
};

export const JournalSearchResults: React.FC<{
  q: string;
  sinceYear?: string;
  matches: JournalSemanticMatch[];
}> = ({ q, sinceYear, matches }) => {
  if (q.length === 0) {
    return (
      <p className="px-3 text-sm text-muted-foreground">
        Enter a phrase and run semantic search across your journal entries.
      </p>
    );
  }

  if (matches.length === 0) {
    return (
      <p className="px-3 text-sm text-muted-foreground">
        No semantic matches found for &quot;{q}&quot;.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="px-3 text-sm text-muted-foreground">
        Found {matches.length} semantic match
        {matches.length === 1 ? "" : "es"} for &quot;{q}&quot;
        {sinceYear ? ` in ${sinceYear}` : ""}.
      </p>

      <ul className="space-y-3">
        {matches.map((match) => (
          <li
            key={match.journal.id}
            className="min-w-0"
          >
            <Link href={`/journals/${match.journal.createdAtLocal}`} prefetch={false} className="block space-y-1 rounded-lg px-3 py-2.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <time dateTime={match.journal.createdAtLocal} className="text-sm font-medium">{prettyDate(match.journal.createdAtLocal)}</time>

              <div className="flex items-center justify-between">
                {(() => {
                  const confidence = getConfidenceInfo(match.distance);
                  return (
                    <span
                      className={`text-xs font-medium ${confidence.className}`}
                      title={confidence.title}
                    >
                      {confidence.label}
                    </span>
                  );
                })()}
              </div>
            </div>

            <p className="line-clamp-3 break-words text-xs leading-relaxed text-muted-foreground">{getPreview(match.journal.entry.content ?? "")}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};
