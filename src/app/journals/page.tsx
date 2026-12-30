import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Journals({
  searchParams,
}: {
  searchParams?: Promise<{ sinceYear?: string; q?: string; page?: string; view?: string }>;
}) {
  const params = await searchParams;
  // Existing archive bookmarks and links continue to open history, rather than losing their query.
  const archive = new URLSearchParams();
  for (const key of ["sinceYear", "q", "page"] as const) {
    const value = params?.[key];
    if (typeof value === "string" && value.trim()) archive.set(key, value.trim());
  }
  if (params?.view === "entries" || archive.size > 0) {
    redirect(`/journals/entries${archive.size ? `?${archive}` : ""}`);
  }

  // The existing client gate resolves the device's local date, checks for an entry,
  // and opens today's editor without ever creating a duplicate entry automatically.
  redirect("/journals/new?today=1");
}
