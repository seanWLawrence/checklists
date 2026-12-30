import { EitherAsync } from "purify-ts/EitherAsync";
import Link from "next/link";
import { renderJournalContent } from "../lib/render-journal-content.lib";
import { Mic, FileAudio, PencilLine, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

import { Heading } from "@/components/heading";
import { CreatedAtLocal } from "../journal.types";
import { Slider } from "@/components/ui/slider";
import { loadJournalDates, loadJournalEntry } from "../components/journal-timeline-data.server";
import { prettyDate } from "../lib/pretty-date.lib";
import { RelativeTime } from "@/components/relative-time";
import { AssetList } from "@/components/asset-list";
import { Fieldset } from "@/components/fieldset";
import { getPresignedGetObjectUrl } from "@/lib/aws/s3/get-presigned-get-object-url";
import { getJournalCheckInDisplayGroups, JOURNAL_RATING_FIELDS } from "../lib/journal-check-in";
import { getJournalAssetResponseContentType } from "../lib/get-journal-asset-response-content-type.lib";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { getSentimentValenceInfo } from "../lib/get-sentiment-valence-info.lib";
import { getAdjacentCreatedAtLocals } from "../lib/get-adjacent-created-at-locals.lib";
import { JournalWorkspace } from "../components/journal-workspace.server";

const amountLabels = { some: "Some", medium: "Medium", aLot: "A lot" } as const;
const amountLevels = { some: 1, medium: 2, aLot: 3 } as const;

type Params = Promise<{ createdAtLocal: string }>;

const Journal: React.FC<{ params: Params }> = async ({ params }) => {
  const page = await EitherAsync(async ({ liftEither, fromPromise }) => {
    const createdAtLocal = await liftEither(CreatedAtLocal.decode((await params).createdAtLocal));
    const journal = await liftEither(await loadJournalEntry(createdAtLocal));
    const allCreatedAtLocals = (await loadJournalDates()).orDefault([]);
    const { previousCreatedAtLocal, nextCreatedAtLocal } = getAdjacentCreatedAtLocals({
      createdAtLocal: journal.createdAtLocal,
      createdAtLocals: allCreatedAtLocals,
    });

    const assets = journal.entry.assets ?? [];
    const content = journal.entry.content?.trim();
    const activityGroups = getJournalCheckInDisplayGroups({ checkIn: journal.checkIn });
    const assetUrls = await fromPromise(EitherAsync.all(assets.map((asset) =>
      EitherAsync(async ({ fromPromise }) => {
        const previewUrl = await fromPromise(getPresignedGetObjectUrl({
          filename: asset.filename,
          responseContentType: getJournalAssetResponseContentType({ filename: asset.filename }),
        }));
        return { asset, previewUrl };
      }),
    )));
    const sentiment = journal.analysis?.sentiment;
    const sentimentInfo = sentiment ? getSentimentValenceInfo(sentiment.valence) : undefined;
    const editUrl = `/journals/${createdAtLocal}/edit`;

    return (
      <JournalWorkspace selectedDate={createdAtLocal}>
        <article className="min-w-0 space-y-4 md:space-y-5">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-link">Daily journal</p>
              <Heading level={1}>{prettyDate(journal.createdAtLocal)}</Heading>
              <RelativeTime date={journal.updatedAtIso} />
            </div>
            <Link href={editUrl} className={buttonVariants()}><PencilLine aria-hidden="true" /> Edit</Link>
          </header>

          <Fieldset legend="Voice & attachments">
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`${editUrl}?focus=record`} className={buttonVariants({ variant: "outline" })}><Mic aria-hidden="true" /> Record</Link>
              <Link href={`${editUrl}?focus=import`} className={buttonVariants({ variant: "outline" })}><FileAudio aria-hidden="true" /> Import</Link>
            </div>
            {assetUrls.length > 0 ? (
              <AssetList showTranscriptionStatus assets={assetUrls.map(({ asset, previewUrl }) => ({ ...asset, previewUrl }))} />
            ) : <p className="text-sm text-muted-foreground">No recordings or attachments yet.</p>}
            {(journal.entry.transcriptionRaw?.trim() || assets.some((asset) => asset.transcriptionMetadata)) && (
              <details className="group/technical text-xs text-muted-foreground">
                <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-md py-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                  <ChevronDown aria-hidden="true" className="size-3.5 -rotate-90 transition-transform group-open/technical:rotate-0" /> Technical details
                </summary>
                <div className="mt-2 space-y-2 pl-5">
                {journal.entry.transcriptionRaw?.trim() && (
                  <details className="group text-sm">
                    <summary className="flex cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
                      <ChevronDown aria-hidden="true" className="size-4 -rotate-90 text-muted-foreground transition-transform group-open:rotate-0" /> View raw transcription
                    </summary>
                    <pre className="mt-2 whitespace-pre-wrap break-words text-xs text-muted-foreground">{journal.entry.transcriptionRaw}</pre>
                  </details>
                )}
                {assets.filter((asset) => asset.transcriptionMetadata).map((asset) => (
                  <details className="group text-sm" key={asset.filename}>
                    <summary className="flex cursor-pointer list-none items-center gap-2 break-all text-muted-foreground [&::-webkit-details-marker]:hidden">
                      <ChevronDown aria-hidden="true" className="size-4 shrink-0 -rotate-90 transition-transform group-open:rotate-0" /> {asset.filename} metadata
                    </summary>
                    <pre className="mt-2 whitespace-pre-wrap break-words text-xs">{JSON.stringify(asset.transcriptionMetadata, null, 2)}</pre>
                  </details>
                ))}
                </div>
              </details>
            )}
          </Fieldset>

          <Fieldset legend="Daily check-in">
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              {JOURNAL_RATING_FIELDS.map(({ key, label }) => {
                const value = journal.checkIn.ratings?.[key];
                return value === undefined ? (
                  <div key={key} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium">{label}</span>
                    <span className="text-muted-foreground">Not rated</span>
                  </div>
                ) : <Slider key={key} label={`${label} (low to high)`} value={value} readOnly />;
              })}
            </div>
          </Fieldset>

          <Fieldset legend="Journal">
            {content ? (
              <div className="prose prose-sm max-w-none break-words dark:prose-invert prose-headings:font-semibold prose-pre:overflow-x-auto prose-img:max-w-full prose-ul:list-disc prose-ul:pl-5 prose-ol:list-decimal prose-ol:pl-5 prose-li:marker:text-muted-foreground" dangerouslySetInnerHTML={{ __html: renderJournalContent(content) }} />
            ) : <p className="text-sm text-muted-foreground">Nothing written yet.</p>}
            <Link href={`${editUrl}?focus=write`} className={cn(buttonVariants({ variant: "ghost" }), "w-fit self-start gap-2 px-3")}><PencilLine aria-hidden="true" /> {content ? "Edit writing" : "Write a thought"}</Link>
          </Fieldset>

          <section className="space-y-3">
            <Heading level={2}>Activities</Heading>
            {activityGroups.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activities logged.</p>
            ) : (
              <div className="grid items-start gap-3 xl:grid-cols-2">
                {activityGroups.map((group) => (
                  <Fieldset key={group.key} legend={group.label}>
                    <ul className="space-y-2">
                      {group.items.map((item) => (
                        <li key={item.key} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_3.25rem] items-center gap-2 py-0.5">
                          <span className="min-w-0 text-sm">{item.label}</span>
                          <span aria-hidden="true" className="flex gap-0.5">
                            {[1, 2, 3].map((level) => (
                              <span key={level} className={cn(
                                "h-2 w-3.5 rounded-sm",
                                level <= amountLevels[item.value]
                                  ? group.key === "vices" ? "bg-destructive" : "bg-primary"
                                  : "bg-muted",
                              )} />
                            ))}
                          </span>
                          <span className="text-right text-xs font-medium text-muted-foreground">{amountLabels[item.value]}</span>
                        </li>
                      ))}
                    </ul>
                  </Fieldset>
                ))}
              </div>
            )}
          </section>

          <Fieldset legend="AI insights">
            {journal.analysis?.dailySummary && <p className="whitespace-pre-wrap text-sm leading-relaxed">{journal.analysis.dailySummary}</p>}
            {sentimentInfo && sentiment && (
              <p className="text-sm text-muted-foreground">
                Sentiment: <span className={sentimentInfo.className} title={`Valence ${sentiment.valence.toFixed(2)}${typeof sentiment.confidence === "number" ? ` / Confidence ${Math.round(sentiment.confidence * 100)}%` : ""}`}>{sentimentInfo.label}</span>
              </p>
            )}
            {!journal.analysis?.dailySummary && !sentiment && <p className="text-sm text-muted-foreground">No AI analysis yet.</p>}
          </Fieldset>

          {(previousCreatedAtLocal || nextCreatedAtLocal) && (
            <nav aria-label="Adjacent entries" className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {previousCreatedAtLocal ? <Link href={`/journals/${previousCreatedAtLocal}`} className={buttonVariants({ variant: "ghost" })}><ChevronLeft aria-hidden="true" /> {prettyDate(previousCreatedAtLocal, { withYear: false })}</Link> : <span />}
              {nextCreatedAtLocal && <Link href={`/journals/${nextCreatedAtLocal}`} className={buttonVariants({ variant: "ghost" })}>{prettyDate(nextCreatedAtLocal, { withYear: false })} <ChevronRight aria-hidden="true" /></Link>}
            </nav>
          )}
        </article>
      </JournalWorkspace>
    );
  }).mapLeft((error) => (
    <div className="space-y-3">
      <Heading level={1}>Journal</Heading>
      <p role="alert" className="text-sm text-muted-foreground">Couldn’t load this entry: {String(error)}</p>
      <Link href="/journals" className={buttonVariants({ variant: "outline" })}>Back to journals</Link>
    </div>
  )).run();

  return page.extract();
};

export default Journal;
