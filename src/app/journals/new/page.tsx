import { NewJournalRedirectEffect } from "./new-journal-redirect-effect";
import { TodayJournalGate } from "./today-journal-gate";
import { JournalForm } from "../components/journal-form";
import { JournalWorkspace } from "../components/journal-workspace.server";
import { parseJournalEntryFocus } from "../lib/journal-entry-focus";

const NewJournal = async ({ searchParams }: { searchParams: Promise<{ today?: string; focus?: string }> }) => {
  const params = await searchParams;
  const focus = parseJournalEntryFocus(params.focus);
  return (
    <JournalWorkspace>
      {params.today === "1" ? (
        <TodayJournalGate focus={focus}><JournalForm focus={focus} today /></TodayJournalGate>
      ) : (
        <>
          <NewJournalRedirectEffect />
          <JournalForm focus={focus} />
        </>
      )}
    </JournalWorkspace>
  );
};

export default NewJournal;
