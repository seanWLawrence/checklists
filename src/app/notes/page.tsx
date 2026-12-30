import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/link-button";
import { Heading } from "@/components/heading";
import { Label } from "@/components/label";
import { Input } from "@/components/input";
import { SubmitButton } from "@/components/submit-button";

import { EitherAsync } from "purify-ts/EitherAsync";
import { getAllNotes } from "./model/get-all-notes.model";
import { redirect } from "next/navigation";
import { groupItemsByNameCategory } from "@/lib/group-items-by-name-category";

export const dynamic = "force-dynamic";

const HIDDEN_PREFIX = "Hidden/";

const Notes: React.FC<{
  searchParams?: Promise<{ q?: string }>;
}> = async ({ searchParams }) => {
  const resolvedSearchParams = await searchParams;
  const q =
    typeof resolvedSearchParams?.q === "string"
      ? resolvedSearchParams.q.trim()
      : "";

  const page = await EitherAsync(async ({ fromPromise }) => {
    const notes = await fromPromise(getAllNotes());
    const filteredNotes =
      q.length > 0
        ? notes.filter((note) =>
            note.name.toLowerCase().includes(q.toLowerCase()),
          )
        : notes.filter((note) => !note.name.trim().startsWith(HIDDEN_PREFIX));
    const categorizedNotes = groupItemsByNameCategory({
      items: filteredNotes,
    });

    return (
      <main>
        <section className="space-y-3 md:space-y-5">
          <div className="flex items-center gap-3 md:justify-between">
            <Heading level={1}>Notes</Heading>

            <LinkButton href="/notes/new" variant="primary">
              New note
            </LinkButton>
          </div>

          <form
            className="space-y-2"
            action={async (formData) => {
              "use server";
              const searchText = formData.get("q");
              const trimmedSearchText =
                typeof searchText === "string" ? searchText.trim() : "";
              const params = new URLSearchParams();

              if (trimmedSearchText !== "") {
                params.set("q", trimmedSearchText);
              }

              redirect(
                `/notes${params.size > 0 ? `?${params.toString()}` : ""}`,
              );
            }}
          >
            <div className="flex w-full max-w-xl items-end gap-2">
              <Label label="Search notes">
                <Input
                  name="q"
                  defaultValue={q}
                  placeholder="Search by note name"
                  autoComplete="off"
                  className="min-w-0"
                />
              </Label>

              <SubmitButton variant="primary">Filter</SubmitButton>
            </div>
          </form>

          {!categorizedNotes.length && (
            <p className="text-sm text-muted-foreground">No items.</p>
          )}

          <div className="space-y-3 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0 lg:gap-5 xl:grid-cols-3">
            {categorizedNotes.map(({ category, items }) => {
              return (
                <Card size="sm" className="gap-2 px-4 md:min-w-0 md:gap-3 md:p-5" key={category}>
                  <Heading level={3}>{category}</Heading>

                  <div className="flex flex-wrap md:flex-col md:gap-1.5">
                    {items.map(({ id, name }) => {
                      return (
                        <LinkButton
                          href={`/notes/${id}`}
                          key={id}
                          variant="ghost"
                          className="mr-2 mb-2 max-w-full min-w-0 h-auto min-h-7 pointer-coarse:min-h-9 bg-muted/60 text-left [&>span]:min-w-0 [&>span]:break-words [&>span]:whitespace-normal [&>span]:text-wrap md:mr-0 md:mb-0 md:w-full md:justify-start md:bg-transparent md:hover:bg-muted"
                        >
                          {name}
                        </LinkButton>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      </main>
    );
  }).mapLeft((error) => {
    return (
      <main>
        <section className="space-y-3">
          <Heading level={1}>Notes</Heading>

          <div className="space-y-2">
            <p>Error loading notes</p>

            <pre className="text-xs text-red-800 max-w-prose">
              {String(error)}
            </pre>
          </div>
        </section>
      </main>
    );
  });

  return page.extract();
};

export default Notes;
