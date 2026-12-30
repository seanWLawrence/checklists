import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EitherAsync } from "purify-ts/EitherAsync";

import { Heading } from "@/components/heading";
import { Card } from "@/components/ui/card";
import { AssetSection, OrphanedAssetsSection, type AssetGalleryItem, type OrphanedAssetItem } from "./asset-gallery";
import { AssetRangeFilter, filterAssetRange } from "./asset-range-filter";
import { getAllItems } from "@/lib/redis/get-all-items";
import { scan } from "@/lib/redis/scan";
import { getPresignedGetObjectUrl } from "@/lib/aws/s3/get-presigned-get-object-url";
import { listObjects } from "@/lib/aws/s3/list-objects";
import { validateUserLoggedIn } from "@/lib/auth/validate-user-logged-in";
import {
  Journal,
  JournalAssetVariant,
} from "../../journal.types";
import { parseSinceRange } from "../../lib/parse-since-range.lib";
import { getJournalAssetResponseContentType } from "../../lib/get-journal-asset-response-content-type.lib";
import { getAllJournalsScanKeys } from "../../model/get-all-created-at-locals.model";
import { getAssetVariantFromFilename } from "@/lib/assets/asset-extensions";

export const dynamic = "force-dynamic";

const GROUPS = [
  { key: "image", title: "Photos" },
  { key: "video", title: "Videos" },
  { key: "audio", title: "Audio" },
] as const;

const ORPHANED_ASSET_MIN_AGE_MS = 60 * 60 * 1000;

const JournalAssetsPage: React.FC<{
  params: Promise<{ since: string }>;
}> = async ({ params }) => {
  const { since: unsafeSince } = await params;

  const page = await EitherAsync(async ({ fromPromise, liftEither }) => {
    const { since, from, to } = await liftEither(parseSinceRange(unsafeSince));
    const user = await fromPromise(validateUserLoggedIn({}));
    const validatedKeys = await fromPromise(
      EitherAsync.all(
        getAllJournalsScanKeys({ user }).map((key) => scan({ key })),
      ).map((groups) => [...new Set(groups.flat())]),
    );
    const journals = await fromPromise(
      getAllItems({ keys: validatedKeys, decoder: Journal }),
    );
    const allS3Objects = await fromPromise(listObjects());

    const filteredJournals = journals.filter((journal) => {
      return from <= journal.createdAtLocal && journal.createdAtLocal <= to;
    });

    const flattenedAssets = filteredJournals.flatMap((journal) => {
      return (journal.entry.assets ?? []).map((asset) => ({
        ...asset,
        createdAtLocal: journal.createdAtLocal,
        updatedAtIso: journal.updatedAtIso,
      }));
    });
    const referencedAssetFilenames = new Set(
      journals.flatMap((journal) =>
        (journal.entry.assets ?? []).map((asset) => asset.filename),
      ),
    );
    const orphanedAssetCandidates = allS3Objects
      .filter((object) => !referencedAssetFilenames.has(object.key))
      .filter((object) => {
        if (!object.lastModified) {
          return false;
        }

        return (
          Date.now() - object.lastModified.getTime() >=
          ORPHANED_ASSET_MIN_AGE_MS
        );
      })
      .map((object) => ({
        filename: object.key,
        variant: getAssetVariantFromFilename(object.key),
        lastModified: object.lastModified!,
      }))
      .filter(
        (
          object,
        ): object is {
          filename: string;
          variant: JournalAssetVariant;
          lastModified: Date;
        } => object.variant !== null,
      );

    const withPreviewUrls = await fromPromise(
      EitherAsync.all(
        flattenedAssets.map((asset) =>
          EitherAsync(async ({ fromPromise }) => {
            const previewUrl = await fromPromise(
              getPresignedGetObjectUrl({
                filename: asset.filename,
                responseContentType: getJournalAssetResponseContentType({
                  filename: asset.filename,
                }),
              }),
            );

            return {
              ...asset,
              previewUrl,
            };
          }),
        ),
      ),
    );
    const orphanedAssets = await fromPromise(
      EitherAsync.all(
        orphanedAssetCandidates.map((asset) =>
          EitherAsync(async ({ fromPromise }) => {
            const previewUrl = await fromPromise(
              getPresignedGetObjectUrl({
                filename: asset.filename,
                responseContentType: getJournalAssetResponseContentType({
                  filename: asset.filename,
                }),
              }),
            );

            return {
              filename: asset.filename,
              previewUrl,
              variant: asset.variant,
              lastModifiedIso: asset.lastModified.toISOString(),
            };
          }),
        ),
      ),
    );

    const sortedAssets: AssetGalleryItem[] = [...withPreviewUrls].sort((a, b) => {
      const byUpdated = b.updatedAtIso.getTime() - a.updatedAtIso.getTime();
      if (byUpdated !== 0) {
        return byUpdated;
      }

      return a.filename.localeCompare(b.filename);
    });

    const imageAssets = sortedAssets.filter(
      (asset) => asset.variant === "image",
    );
    const audioAssets = sortedAssets.filter(
      (asset) => asset.variant === "audio",
    );
    const videoAssets = sortedAssets.filter(
      (asset) => asset.variant === "video",
    );
    const sortedOrphanedAssets: OrphanedAssetItem[] = [...orphanedAssets].sort((a, b) =>
      b.lastModifiedIso.localeCompare(a.lastModifiedIso),
    );

    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="space-y-3">
          <Link href="/journals/entries" className={buttonVariants({ variant: "ghost" })}><ArrowLeft aria-hidden="true" /> Entries</Link>
          <Heading level={1}>Journal assets</Heading>
        </header>

        <Card className="gap-4 px-4 sm:px-5">
          <AssetRangeFilter
            from={from}
            to={to}
            action={async (formData) => {
              "use server";
              redirect(`/journals/assets/${filterAssetRange(formData, since)}`);
            }}
          />
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{sortedAssets.length}</span> asset{sortedAssets.length === 1 ? "" : "s"} from{" "}
            <span className="font-semibold text-foreground">{filteredJournals.length}</span> journal{filteredJournals.length === 1 ? "" : "s"} in this range.
          </p>
        </Card>

        <div className="space-y-6">
          <AssetSection title={GROUPS[0].title} items={imageAssets} />
          <AssetSection title={GROUPS[1].title} items={videoAssets} />
          <AssetSection title={GROUPS[2].title} items={audioAssets} />
          <OrphanedAssetsSection items={sortedOrphanedAssets} since={since} />
        </div>
      </div>
    );
  })
    .mapLeft((error) => {
      return (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Failed to load journal assets.
          </p>
          <pre className="text-xs text-destructive break-words whitespace-pre-wrap">{String(error)}</pre>
        </div>
      );
    })
    .run();

  return page.extract();
};

export default JournalAssetsPage;
