import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/link-button";
import { Heading } from "@/components/heading";

import { EitherAsync } from "purify-ts/EitherAsync";
import { getAllChecklistsV2 } from "./model/get-all-checklists-v2.model";
import { groupItemsByNameCategory } from "@/lib/group-items-by-name-category";

export const dynamic = "force-dynamic";

const ChecklistsV2: React.FC = async () => {
  const page = await EitherAsync(async ({ fromPromise }) => {
    const checklists = await fromPromise(getAllChecklistsV2());

    const categorizedChecklists = groupItemsByNameCategory({
      items: checklists,
    });

    return (
      <main className="space-y-6">
        <section className="space-y-3 md:space-y-5">
          <div className="flex items-center gap-3 md:justify-between">
            <Heading level={1}>Checklists</Heading>

            <LinkButton href="/checklists/new" variant="primary">
              New checklist
            </LinkButton>
          </div>

          {!categorizedChecklists.length && (
            <p className="text-sm text-muted-foreground">No items.</p>
          )}

          <div className="space-y-3 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0 lg:gap-5 xl:grid-cols-3">
            {categorizedChecklists.map(({ category, items }) => {
              return (
                <Card size="sm" className="gap-2 px-4 md:min-w-0 md:gap-3 md:p-5" key={category}>
                  <Heading level={3}>{category}</Heading>

                  <div className="flex flex-wrap md:flex-col md:gap-1.5" key={category}>
                    {items.map(({ id, name }) => {
                      return (
                        <LinkButton
                          href={`/checklists/${id}`}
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
          <Heading level={1}>Checklists</Heading>

          <div className="space-y-2">
            <p>Error loading checklists</p>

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

export default ChecklistsV2;
