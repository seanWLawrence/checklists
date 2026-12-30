import { JournalTimelineSkeleton } from "../components/journal-workspace-frame";

export default function Loading() {
  return (
    <main aria-busy="true" className="mx-auto w-full min-w-0 max-w-3xl">
      <JournalTimelineSkeleton />
    </main>
  );
}
