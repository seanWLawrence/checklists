import type { CreatedAtLocal, Journal } from "../journal.types";

export const TIMELINE_PAGE_SIZE = 15;

export function getTimelinePage({
  dates,
  year,
  page,
  selectedDate,
}: {
  dates: CreatedAtLocal[];
  year?: string;
  page?: string;
  selectedDate?: string;
}) {
  const sorted = [...new Set(dates)].sort((a, b) => b.localeCompare(a));
  const years = [...new Set(sorted.map((date) => date.slice(0, 4)))];
  const filtered = year ? sorted.filter((date) => date.startsWith(year + "-")) : sorted;
  const pageCount = Math.max(1, Math.ceil(filtered.length / TIMELINE_PAGE_SIZE));
  const selectedIndex = filtered.findIndex((date) => date === selectedDate);
  const requestedPage = page && /^\d+$/.test(page) ? Number(page) : 1;
  const currentPage = Math.min(pageCount, Math.max(1,
    selectedIndex !== -1 ? Math.floor(selectedIndex / TIMELINE_PAGE_SIZE) + 1 : requestedPage,
  ));
  const visibleDates = filtered.slice(
    (currentPage - 1) * TIMELINE_PAGE_SIZE,
    currentPage * TIMELINE_PAGE_SIZE,
  );
  return { years, visibleDates, currentPage, pageCount, total: filtered.length };
}

export function getTimelinePreview(journal?: Journal) {
  if (!journal) return undefined;
  const text = (journal.entry.content || journal.entry.transcriptionRaw || "")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  const excerpt = text || journal.analysis?.dailySummary?.trim();
  const ratings = journal.checkIn.ratings;
  return {
    excerpt: excerpt ? excerpt.slice(0, 120) + (excerpt.length > 120 ? "…" : "") : undefined,
    ratings: ratings ? [
      { label: "Mood", value: ratings.mood },
      { label: "Energy", value: ratings.energy },
      { label: "Productivity", value: ratings.productivity },
    ].filter((rating) => rating.value !== undefined) : [],
    assetCount: journal.entry.assets?.length ?? 0,
  };
}
