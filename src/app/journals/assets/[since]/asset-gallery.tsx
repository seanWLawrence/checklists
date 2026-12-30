import { Audio } from "@/components/audio";
import { Video } from "@/components/video";
import { Image } from "@/components/image";
import { LinkButton } from "@/components/link-button";
import { SubmitButton } from "@/components/submit-button";
import { buttonClassName } from "@/components/button-classes";
import { BrowserLocalAssetTime } from "@/components/browser-local-asset-time";
import { Card } from "@/components/ui/card";
import { prettyDate } from "../../lib/pretty-date.lib";
import { attachOrphanedAssetAction } from "../../actions/attach-orphaned-asset.action";
import type { CreatedAtLocal, JournalAssetVariant } from "../../journal.types";

export type AssetGalleryItem = {
  filename: string;
  caption: string;
  variant: JournalAssetVariant;
  previewUrl: string;
  createdAtLocal: CreatedAtLocal;
  updatedAtIso: Date;
  fileSizeBytes?: number;
};

export type OrphanedAssetItem = {
  filename: string;
  previewUrl: string;
  variant: JournalAssetVariant;
  lastModifiedIso: string;
};

function formatSize(bytes?: number) {
  if (bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return null;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)} KB`;
  return `${bytes} B`;
}

function AssetMedia({ asset, label }: { asset: Pick<AssetGalleryItem, "variant" | "previewUrl">; label: string }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-md [&_audio]:max-w-full [&_img]:max-h-96 [&_img]:object-contain [&_video]:max-h-96">
      {asset.variant === "image" && <Image src={asset.previewUrl} alt={label} />}
      {asset.variant === "audio" && <Audio src={asset.previewUrl} />}
      {asset.variant === "video" && <Video src={asset.previewUrl} />}
    </div>
  );
}

function DownloadAsset({ filename, previewUrl }: { filename: string; previewUrl: string }) {
  return (
    <a href={previewUrl} download={filename} target="_blank" rel="noreferrer"
      className={buttonClassName({ variant: "outline" })}>
      Download
    </a>
  );
}

export function AssetSection({ title, items }: { title: string; items: AssetGalleryItem[] }) {
  return (
    <section aria-label={title} className="min-w-0 space-y-3">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground">{items.length}</span>
      </header>
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          No {title.toLowerCase()} in this range.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {items.map((asset) => {
            const size = formatSize(asset.fileSizeBytes);
            const title = asset.caption.trim() || asset.filename;
            return (
              <article key={`${asset.createdAtLocal}-${asset.filename}`} className="min-w-0">
                <Card className="h-full min-w-0 gap-3 px-3 sm:px-4">
                  <header className="min-w-0 space-y-1">
                    <p className="break-words text-sm font-semibold text-foreground">{title}</p>
                    <p className="text-xs text-muted-foreground">
                      {prettyDate(asset.createdAtLocal)}{size && <> · {size}</>}
                    </p>
                    {title !== asset.filename && <p className="break-all text-xs text-muted-foreground">{asset.filename}</p>}
                  </header>
                  <AssetMedia asset={asset} label={title} />
                  <div className="mt-auto flex flex-wrap justify-end gap-2 pt-1">
                    <LinkButton href={`/journals/${asset.createdAtLocal}`} variant="ghost">View journal</LinkButton>
                    <DownloadAsset filename={asset.filename} previewUrl={asset.previewUrl} />
                  </div>
                </Card>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function OrphanedAssetsSection({ items, since }: { items: OrphanedAssetItem[]; since: string }) {
  return (
    <section aria-label="Unreferenced assets" className="min-w-0 space-y-3 border-t border-border pt-5">
      <header className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight">Unreferenced assets</h2>
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground">{items.length}</span>
        </div>
        <p className="text-sm text-muted-foreground">Uploads older than one hour that are not attached to a journal, across all dates.</p>
      </header>
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          Nothing to review.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {items.map((asset) => (
            <article key={asset.filename} className="min-w-0">
              <Card className="h-full min-w-0 gap-3 px-3 sm:px-4">
                <p className="break-all text-sm font-semibold text-foreground">{asset.filename}</p>
                <AssetMedia asset={asset} label={asset.filename} />
                <form action={async (formData) => {
                  "use server";
                  await attachOrphanedAssetAction({ formData });
                }} className="mt-auto space-y-3 pt-1">
                  <input type="hidden" name="filename" value={asset.filename} />
                  <input type="hidden" name="variant" value={asset.variant} />
                  <input type="hidden" name="since" value={since} />
                  <BrowserLocalAssetTime lastModifiedIso={asset.lastModifiedIso} inputName="createdAtLocal" />
                  <p className="text-xs text-muted-foreground">Caption defaults to the filename. The selected journal must already exist.</p>
                  <div className="flex flex-wrap justify-end gap-2">
                    <DownloadAsset filename={asset.filename} previewUrl={asset.previewUrl} />
                    <SubmitButton variant="primary">Attach to journal</SubmitButton>
                  </div>
                </form>
              </Card>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
