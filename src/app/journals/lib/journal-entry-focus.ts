export type JournalEntryFocus = "record" | "write" | "import";

export function parseJournalEntryFocus(value: unknown): JournalEntryFocus | undefined {
  return value === "record" || value === "write" || value === "import" ? value : undefined;
}
