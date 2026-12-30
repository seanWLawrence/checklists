"use client";
import { Button } from "@/components/button";
import { SubmitButton } from "@/components/submit-button";
import { Heading } from "@/components/heading";
import { ChecklistV2 } from "../checklist-v2.types";
import { Label } from "@/components/label";
import { Textarea } from "@/components/textarea";
import { Input } from "@/components/input";
import { MenuButton } from "@/components/menu-button";
import { Maybe } from "purify-ts/Maybe";
import { useActionState, useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useUnsavedChangesConfirmation } from "@/hooks/use-unsaved-changes-confirmation";
import { structureChecklistContent } from "../[id]/structure-checklist-content";
import {
  checklistV2TaskFormToContent,
  getIsCompletedFromStructuredChecklist,
} from "../[id]/checklist-v2-task-form-to-content";
import { createChecklistV2Action } from "../actions/create-checklist-v2.action";
import { deleteChecklistV2Action } from "../actions/delete-checklist-v2.action";
import { updateChecklistV2Action } from "../actions/update-checklist-v2.action";
import {
  ChecklistShareLinkState,
  createChecklistShareLinkAction,
} from "../actions/create-checklist-share-link.action";

export const ChecklistV2Form: React.FC<{
  checklist?: ChecklistV2;
}> = ({ checklist }) => {
  const isEdit = !!checklist;
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const [shareState, shareAction] = useActionState<
    ChecklistShareLinkState,
    FormData
  >(createChecklistShareLinkAction, {
    url: "",
    expiresAtIso: "",
    error: "",
  });
  const [copied, setCopied] = useState(false);

  const router = useRouter();

  const getIsDirty = useCallback(() => {
    return (
      nameRef.current?.value !== (checklist?.name ?? "") ||
      contentRef.current?.value !== (checklist?.content ?? "")
    );
  }, [checklist?.content, checklist?.name]);

  useUnsavedChangesConfirmation({ formRef, getIsDirty });

  return (
    <div className="w-full space-y-5 md:mx-auto md:max-w-3xl">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <Heading level={1}>{isEdit ? "Edit" : "New"} checklist</Heading>
          <p className="text-sm text-muted-foreground">Organize tasks into sections and contexts.</p>
        </div>

        {isEdit && (
          <MenuButton
            variant="ghost"
            menu={
              <div className="flex flex-col space-y-2">
                {checklist?.content && (
                  <>
                    <form
                      action={async () => {
                        Maybe.fromNullable(contentRef.current).ifJust(
                          (contentRef) => {
                            const content = contentRef.value;

                            const checklist =
                              structureChecklistContent(content);

                            for (const section of checklist.sections) {
                              section.items = [];
                            }

                            const newContent = checklistV2TaskFormToContent({
                              checklist,
                              getIsCompleted:
                                getIsCompletedFromStructuredChecklist({
                                  checklist,
                                }),
                            });

                            contentRef.value = newContent;
                          },
                        );
                      }}
                    >
                      <SubmitButton type="submit" variant="ghost">
                        Clear items
                      </SubmitButton>
                    </form>

                    <form
                      action={async () => {
                        Maybe.fromNullable(contentRef.current).ifJust(
                          (contentRef) => {
                            const content = contentRef.value;

                            const checklist =
                              structureChecklistContent(content);

                            for (const section of checklist.sections) {
                              section.items = section.items.filter(
                                (i) => !i.completed,
                              );
                            }

                            const newContent = checklistV2TaskFormToContent({
                              checklist,
                              getIsCompleted:
                                getIsCompletedFromStructuredChecklist({
                                  checklist,
                                }),
                            });

                            contentRef.value = newContent;
                          },
                        );
                      }}
                    >
                      <SubmitButton type="submit" variant="ghost">
                        Clear completed items
                      </SubmitButton>
                    </form>
                  </>
                )}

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

                          await createChecklistV2Action(formData);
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
                        .chain(() => Maybe.fromNullable(checklist))
                        .ifJust(async (checklist) => {
                          await deleteChecklistV2Action(checklist.id);

                          router.push("/checklists");
                        });
                    }}
                  >
                    <SubmitButton type="submit" variant="ghost">
                      Delete
                    </SubmitButton>
                  </form>
                )}

                {isEdit && (
                  <form action={shareAction}>
                    <input
                      type="hidden"
                      name="checklistId"
                      value={checklist?.id}
                    />
                    <SubmitButton type="submit" variant="ghost">
                      Create share link
                    </SubmitButton>
                  </form>
                )}
              </div>
            }
          />
        )}
      </header>

      {shareState.error && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{shareState.error}</p>
      )}

      {shareState.url && (
        <div className="flex flex-wrap items-end gap-3 rounded-lg bg-card p-4 ring-1 ring-foreground/10">
          <Label label="Share link (expires in 1 day)" className="min-w-0 flex-1">
            <Input value={shareState.url} readOnly className="w-full max-w-none bg-muted" />
          </Label>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(shareState.url).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              });
            }}
          >
            {copied ? "Copied!" : "Copy link"}
          </Button>
        </div>
      )}

      <form
        ref={formRef}
        action={checklist ? updateChecklistV2Action : createChecklistV2Action}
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
            defaultValue={checklist?.name}
            required
          />
        </Label>

        {checklist && (
          <input
            name="metadata"
            type="hidden"
            value={JSON.stringify(checklist)}
            readOnly
            required
          />
        )}

        <Label label="Content" className="[&>span]:font-medium [&>span]:text-foreground">
          <Textarea
            name="content"
            defaultValue={checklist?.content}
            rows={20}
            className="w-full max-w-none resize-y pointer-fine:md:text-sm/relaxed"
            aria-describedby="editor-content-help"
            required
            ref={contentRef}
          />
        </Label>
        <p id="editor-content-help" className="text-xs text-muted-foreground">Start each section with a heading, list tasks on separate lines, and leave a blank line between sections.</p>

        <div className="flex w-full justify-end">
          <SubmitButton type="submit" variant="primary">
            Save
          </SubmitButton>
        </div>
      </form>
    </div>
  );
};
