"use client";
import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { EllipsisVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Journal } from "../../journal.types";
import { deleteJournalAction } from "../../actions/delete-journal.action";

function DeleteJournalMenu({ onDelete }: { onDelete: () => void }) {
  const { pending } = useFormStatus();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button aria-label="Journal options" type="button" variant="ghost" size="icon" disabled={pending} aria-busy={pending || undefined} />}>
        <EllipsisVertical aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem value="delete" destructive disabled={pending} onSelect={onDelete}>
          <Trash2 aria-hidden="true" /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const DeleteJournalForm: React.FC<{ journal: Journal }> = ({
  journal,
}) => {
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={formRef}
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
      <DeleteJournalMenu onDelete={() => formRef.current?.requestSubmit()} />
    </form>
  );
};
