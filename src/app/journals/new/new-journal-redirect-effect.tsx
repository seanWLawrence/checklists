"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { journalExistsAction } from "../actions/journal-exists.action";
import { CreatedAtLocal } from "../journal.types";
import { Maybe } from "purify-ts/Maybe";

export const NewJournalRedirectEffect: React.FC = () => {
  const router = useRouter();

  useEffect(() => {
    const todayLocal = CreatedAtLocal.decode(new Date());
    let isMounted = false;

    if (todayLocal.isRight()) {
      isMounted = true;

      journalExistsAction(todayLocal.extract()).then((exists) => {
        if (isMounted && exists) {
          Maybe.fromFalsy(
            window.confirm("Journal exists for today. Want to edit it?"),
          ).ifJust(() => {
            router.replace(`/journals/${todayLocal.extract()}/edit`);
          });
        }
      }).catch(() => { /* Leave the manual new journal form available. */ });
    }

    return () => {
      isMounted = false;
    };
  }, [router]);

  return null;
};
