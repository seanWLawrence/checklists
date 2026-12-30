import { EitherAsync } from "purify-ts/EitherAsync";
import Link from "next/link";
import { renderJournalContent } from "../lib/render-journal-content.lib";
import { PencilLine, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

import { Heading } from "@/components/heading";
import { CreatedAtLocal } from "../journal.types";
import { Slider } from "@/components/ui/slider";
import { loadJournalDates, loadJournalEntry } from "../components/journal-timeline-data.server";
import { prettyDate } from "../lib/pretty-date.lib";
import { AssetList } from "@/components/asset-list";
import { Fieldset } from "@/components/fieldset";
import { getPresignedGetObjectUrl } from "@/lib/aws/s3/get-presigned-get-object-url";
import { JOURNAL_RATING_FIELDS } from "../lib/journal-check-in";
import { getJournalAssetResponseContentType } from "../lib/get-journal-asset-response-content-type.lib";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { getSentimentValenceInfo } from "../lib/get-sentiment-valence-info.lib";
import { getAdjacentCreatedAtLocals } from "../lib/get-adjacent-created-at-locals.lib";
import { JournalWorkspace } from "../components/journal-workspace.server";
import { JournalActivitySummary } from "../components/journal-activity-summary";
import { JournalVoiceActions } from "../components/journal-voice-actions";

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
            <Heading level={1} className="min-w-0">{prettyDate(journal.createdAtLocal)}</Heading>
            <Link href={editUrl} className={buttonVariants()}><PencilLine aria-hidden="true" /> Edit</Link>
          </header>

          <Fieldset appearance="plain" legend="Voice & attachments">
            <JournalVoiceActions
              editUrl={editUrl}
              technicalDetails={(journal.entry.transcriptionRaw?.trim() || assets.some((asset) => asset.transcriptionMetadata)) ? (
                <>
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
                </>
              ) : undefined}
            />
            {assetUrls.length > 0 ? (
              <AssetList showTranscriptionStatus assets={assetUrls.map(({ asset, previewUrl }) => ({ ...asset, previewUrl }))} />
            ) : null}
          </Fieldset>

          <Fieldset appearance="plain" legend="Daily check-in">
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

          <section aria-label="Journal" className="flex min-w-0 flex-col gap-2">
            {content ? (
              <div className="prose prose-sm max-w-none break-words dark:prose-invert prose-headings:mt-4 prose-headings:mb-1 prose-headings:text-sm prose-headings:font-semibold prose-h1:text-base prose-p:my-2 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 prose-li:leading-snug prose-pre:overflow-x-auto prose-img:max-w-full prose-ul:list-disc prose-ul:pl-5 prose-ol:list-decimal prose-ol:pl-5 prose-li:marker:text-muted-foreground" dangerouslySetInnerHTML={{ __html: renderJournalContent(content) }} />
            ) : null}
            <Link href={`${editUrl}?focus=write`} className={cn(buttonVariants({ variant: "ghost" }), "w-fit self-start")}><PencilLine aria-hidden="true" /> {content ? "Edit writing" : "Write a thought"}</Link>
          </section>

          <JournalActivitySummary checkIn={journal.checkIn} />

          <Fieldset appearance="plain" legend="AI insights">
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
      <Link href="/journals/entries" className={buttonVariants({ variant: "outline" })}>Back to entries</Link>
    </div>
  )).run();

  return page.extract();
};

export default Journal;
