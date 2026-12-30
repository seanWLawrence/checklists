import { EitherAsync } from "purify-ts/EitherAsync";

import { Heading } from "@/components/heading";
import { getAllLogs } from "./model/get-all-logs.model";
import { LinkButton } from "@/components/link-button";
import { groupItemsByNameCategory } from "@/lib/group-items-by-name-category";

export const dynamic = "force-dynamic";

const Logs: React.FC = async () => {
  const page = await EitherAsync(async ({ fromPromise }) => {
    const logs = await fromPromise(getAllLogs());
    const categorizedLogs = groupItemsByNameCategory({
      items: [...logs].sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso)),
    });

    return (
      <main className="space-y-3 md:space-y-5">
        <div className="flex items-center gap-3 md:justify-between">
          <Heading level={1}>Logs</Heading>

          <LinkButton href="/logs/new" variant="primary" size="lg">
              New log
            </LinkButton>
        </div>

        {!categorizedLogs.length && <p className="text-sm text-muted-foreground">No items.</p>}

        <div className="space-y-1 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0 lg:gap-5 xl:grid-cols-3">
          {categorizedLogs.map(({ category, items }) => (
            <div className="flex min-w-0 flex-col space-y-1 md:rounded-lg md:border md:border-border md:bg-card md:p-5 md:space-y-3" key={category}>
              <Heading level={3}>{category}</Heading>

              <div className="flex flex-wrap md:flex-col md:gap-1.5">
                {items.map((log) => (
                  <LinkButton
                    key={log.id}
                    href={`/logs/${log.id}`}
                    variant="outline"
                    className="mr-2 mb-2 max-w-full min-w-0 [&>span]:min-w-0 [&>span]:break-words [&>span]:whitespace-normal [&>span]:text-wrap md:mr-0 md:mb-0 md:w-full md:h-auto md:min-h-9 md:justify-start md:py-2"
                  >
                    {log.name}
                  </LinkButton>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    );
  }).mapLeft((error) => (
    <main>
      <section className="space-y-3">
        <Heading level={1}>Logs</Heading>

        <div className="space-y-2">
          <p>Error loading logs</p>
          <pre className="text-xs text-red-800 max-w-prose">{String(error)}</pre>
        </div>
      </section>
    </main>
  ));

  return page.extract();
};

export default Logs;
