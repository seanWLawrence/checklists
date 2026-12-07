import { NewJournalRedirectEffect } from "./new-journal-redirect-effect";
import { TodayJournalGate } from "./today-journal-gate";
import { JournalForm } from "../components/journal-form";

const NewJournal = async ({ searchParams }: { searchParams: Promise<{ today?: string }> }) => {
  if ((await searchParams).today === "1") {
    return <TodayJournalGate><JournalForm /></TodayJournalGate>;
  }
  return (
    <>
      <NewJournalRedirectEffect />
      <JournalForm />
    </>
  );
};

export default NewJournal;
