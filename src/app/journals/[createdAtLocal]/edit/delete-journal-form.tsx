"use client";
import { useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Journal } from "../../journal.types";
import { MenuButton } from "@/components/menu-button";
import { deleteJournalAction } from "../../actions/delete-journal.action";

export const DeleteJournalForm: React.FC<{ journal: Journal }> = ({
  journal,
}) => {
  const [error, setError] = useState("");
  return (
    <form
      action={async (formData) => {
        const confirmed = window.confirm("Delete?");

        if (confirmed) {
          const status = await deleteJournalAction(formData);
          setError(status === "conflict" ? "The journal changed. Reopen it before deleting." : "Couldn’t delete the journal.");
        }
      }}
    >
      <input name="metadata" type="hidden" value={JSON.stringify(journal)} />

      <input
        name="createdAtLocal"
        type="hidden"
        value={journal.createdAtLocal}
      />

      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <MenuButton
        menu={
          <div>
            <SubmitButton type="submit" variant="ghost">
              Delete
            </SubmitButton>
          </div>
        }
      />
    </form>
  );
};
