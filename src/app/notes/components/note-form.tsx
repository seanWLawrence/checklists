"use client";
import { SubmitButton } from "@/components/submit-button";
import { Heading } from "@/components/heading";
import { Note } from "../types";
import { Label } from "@/components/label";
import { Textarea } from "@/components/textarea";
import { Input } from "@/components/input";
import { MenuButton } from "@/components/menu-button";
import { Maybe } from "purify-ts/Maybe";
import { useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { deleteNoteAction } from "../actions/delete-note.action";
import { updateNoteAction } from "../actions/update-note.action";
import { createNoteAction } from "../actions/create-note.action";
import { useUnsavedChangesConfirmation } from "@/hooks/use-unsaved-changes-confirmation";

export const NoteForm: React.FC<{
  note?: Note;
}> = ({ note }) => {
  const isEdit = !!note;
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const router = useRouter();

  const getIsDirty = useCallback(() => {
    return (
      nameRef.current?.value !== (note?.name ?? "") ||
      contentRef.current?.value !== (note?.content ?? "")
    );
  }, [note?.content, note?.name]);

  useUnsavedChangesConfirmation({ formRef, getIsDirty });

  return (
    <div className="w-full space-y-5 md:mx-auto md:max-w-3xl">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <Heading level={1}>{isEdit ? "Edit" : "New"} note</Heading>
          <p className="text-sm text-muted-foreground">Capture ideas, references and details.</p>
        </div>

        {isEdit && (
          <MenuButton
            variant="ghost"
            menu={
              <div className="flex flex-col space-y-2">
                {isEdit && (
                  <form
                    action={() => {
                      const name = Maybe.fromNullable(
                        window.prompt("New name?"),
                      );

                      const content = Maybe.fromNullable(
                        contentRef.current,
                      ).map(($el) => $el.value);

                      Maybe.sequence([name, content]).map(
                        async ([name, content]) => {
                          const formData = new FormData();

                          formData.set("name", name);
                          formData.set("content", content);

                          await createNoteAction(formData);
                        },
                      );
                    }}
                  >
                    <SubmitButton type="submit" variant="ghost">
                      Duplicate
                    </SubmitButton>
                  </form>
                )}

                {isEdit && (
                  <form
                    action={async () => {
                      Maybe.fromFalsy(window.confirm("Delete?"))
                        .chain(() => Maybe.fromNullable(note))
                        .ifJust(async (checklist) => {
                          await deleteNoteAction(checklist.id);

                          router.push("/notes");
                        });
                    }}
                  >
                    <SubmitButton type="submit" variant="ghost">
                      Delete
                    </SubmitButton>
                  </form>
                )}
              </div>
            }
          />
        )}
      </header>

      <form
        ref={formRef}
        action={note ? updateNoteAction : createNoteAction}
        className="space-y-5 rounded-lg bg-card p-4 ring-1 ring-foreground/10 md:p-6"
      >
        <Label label="Name" className="[&>span]:font-medium [&>span]:text-foreground">
          <Input
            ref={nameRef}
            className="w-full max-w-none"
            type="text"
            name="name"
            min="1"
            max="5"
            defaultValue={note?.name}
            required
          />
        </Label>

        {note && (
          <input
            name="metadata"
            type="hidden"
            value={JSON.stringify(note)}
            readOnly
            required
          />
        )}

        <Label label="Content" className="[&>span]:font-medium [&>span]:text-foreground">
          <Textarea
            name="content"
            defaultValue={note?.content}
            rows={20}
            className="w-full max-w-none resize-y pointer-fine:md:text-sm/relaxed"
            aria-describedby="editor-content-help"
            required
            ref={contentRef}
          />
        </Label>
        <p id="editor-content-help" className="text-xs text-muted-foreground">Markdown is supported.</p>

        <div className="flex w-full justify-end">
          <SubmitButton type="submit" variant="primary">
            Save
          </SubmitButton>
        </div>
      </form>
    </div>
  );
};
