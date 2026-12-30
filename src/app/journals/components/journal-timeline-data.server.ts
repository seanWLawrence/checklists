import "@nobush/server-only";
import { cache } from "react";
import type { CreatedAtLocal } from "../journal.types";
import { getAllCreatedAtLocals } from "../model/get-all-created-at-locals.model";
import { getJournal } from "../model/get-journal.model";

export const loadJournalDates = cache(() => getAllCreatedAtLocals().run());
export const loadJournalEntry = cache((date: CreatedAtLocal) => getJournal(date).run());
