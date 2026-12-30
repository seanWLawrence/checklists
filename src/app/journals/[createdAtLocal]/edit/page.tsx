import { EitherAsync } from "purify-ts/EitherAsync";

import { JournalWorkspace } from "../../components/journal-workspace.server";
import { parseJournalEntryFocus } from "../../lib/journal-entry-focus";
import { JournalForm } from "../../components/journal-form";
import { CreatedAtLocal } from "../../journal.types";
import { loadJournalEntry } from "../../components/journal-timeline-data.server";

type Params = Promise<{ createdAtLocal: string }>;

const EditJournal: React.FC<{ params: Params; searchParams: Promise<{ focus?: string }> }> = async (props) => {
  const page = await EitherAsync(async ({ liftEither }) => {
    const params = await props.params;

    const createdAtLocal = await liftEither(
      CreatedAtLocal.decode(params.createdAtLocal),
    );

    const journal = await liftEither(await loadJournalEntry(createdAtLocal));

    return (
      <JournalWorkspace selectedDate={createdAtLocal}>
        <JournalForm journal={journal} focus={parseJournalEntryFocus((await props.searchParams).focus)} />
      </JournalWorkspace>
    );
  })
    .mapLeft((e) => {
      return <p>{String(e)}</p>;
    })
    .run();

  return page.extract();
};

export default EditJournal;
