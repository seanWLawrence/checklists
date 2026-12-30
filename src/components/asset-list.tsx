import { Audio } from "@/components/audio";
import { Image } from "@/components/image";
import { Video } from "@/components/video";
import { Button } from "./button";
import { Label } from "@/components/label";
import { Input } from "@/components/input";
import { buttonClassName } from "./button-classes";
import { AssetItemWithPreview } from "@/components/assets/asset.types";
import { JournalAudioAssetRow } from "./journal-audio-asset-row";

type TranscribeStatus = "idle" | "loading" | "done" | "error";

const formatFileSize = ({ fileSizeBytes }: { fileSizeBytes: number }) => {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = fileSizeBytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  const formatted =
    value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1);

  return `${formatted} ${units[unitIndex]}`;
};

export const AssetList: React.FC<{
  assets: AssetItemWithPreview[];
  onRemoveClick?: (
    asset: Pick<AssetItemWithPreview, "filename" | "previewUrl">,
  ) => void;
  onCaptionChange?: (asset: AssetItemWithPreview, caption: string) => void;
  shouldShowCaptionField?: boolean;
  showTranscriptionStatus?: boolean;
  onTranscribeClick?: (asset: AssetItemWithPreview) => void;
  transcribeStatusByFilename?: Record<string, TranscribeStatus>;
  shouldShowTranscribeButton?: (
    asset: AssetItemWithPreview,
    status: TranscribeStatus | undefined,
  ) => boolean;
}> = ({
  assets,
  onRemoveClick,
  onCaptionChange,
  shouldShowCaptionField = true,
  showTranscriptionStatus = false,
  onTranscribeClick,
  transcribeStatusByFilename,
  shouldShowTranscribeButton,
}) => {
  const sortedAssets = [...assets].sort((a, b) =>
    a.variant.localeCompare(b.variant),
  );

  const getTranscribeLabel = (status: TranscribeStatus | undefined) => {
    switch (status) {
      case "loading":
        return "Transcribing...";
      case "done":
        return "Transcribed";
      case "error":
        return "Retry";
      default:
        return "Transcribe";
    }
  };

  if (!sortedAssets.length) {
    return null;
  }

  return (
    <div className="space-y-4">
      {sortedAssets.map((asset) => {
        const transcribeStatus = transcribeStatusByFilename?.[asset.filename];

        if (showTranscriptionStatus && asset.variant === "audio") {
          return (
            <JournalAudioAssetRow
              key={asset.filename}
              asset={asset}
              fileSize={typeof asset.fileSizeBytes === "number" ? formatFileSize({ fileSizeBytes: asset.fileSizeBytes }) : undefined}
              transcribeStatus={transcribeStatus}
              onTranscribeAction={onTranscribeClick && (shouldShowTranscribeButton?.(asset, transcribeStatus) ?? true) ? () => onTranscribeClick(asset) : undefined}
              onRemoveAction={onRemoveClick ? () => onRemoveClick(asset) : undefined}
              onCaptionChangeAction={onCaptionChange && shouldShowCaptionField ? (caption) => onCaptionChange(asset, caption) : undefined}
            />
          );
        }

        return (
          <div key={asset.filename} className="space-y-0">
            <div className="flex items-center justify-between gap-2 text-xs text-zinc-900 dark:text-zinc-100 pb-1">
              <div className="min-w-0">
                <p className="truncate -mb-1 space-x-1">
                  <span>{asset.caption}</span>


                  {typeof asset.fileSizeBytes === "number" && (
                    <span className="text-[10px] text-zinc-600 dark:text-zinc-400">
                      {formatFileSize({ fileSizeBytes: asset.fileSizeBytes })}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <div>
                  <a
                    href={asset.previewUrl}
                    download={asset.filename}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClassName({
                      variant: "ghost",
                      className: "text-xs",
                    })}
                  >
                    <span className="text-nowrap whitespace-nowrap">
                      Download
                    </span>
                  </a>
                </div>

                {onTranscribeClick &&
                  asset.variant === "audio" &&
                  (shouldShowTranscribeButton?.(asset, transcribeStatus) ??
                    true) && (
                    <Button
                      variant="ghost"
                      onClick={() => onTranscribeClick(asset)}
                      className="text-xs"
                      type="button"
                      disabled={transcribeStatus === "loading"}
                    >
                      {getTranscribeLabel(transcribeStatus)}
                    </Button>
                  )}

                {onRemoveClick && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => onRemoveClick(asset)}
                    className="text-xs"
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>

            <div className="mb-2">
              {asset.variant === "image" ? (
                <Image src={asset.previewUrl} alt={asset.caption} />
              ) : asset.variant === "video" ? (
                <Video src={asset.previewUrl} />
              ) : (
                <Audio src={asset.previewUrl} />
              )}
            </div>

            {onCaptionChange && shouldShowCaptionField && (
              <Label label="Caption" className="w-full">
                <Input
                  className="w-full"
                  value={asset.caption}
                  onChange={(event) =>
                    onCaptionChange(asset, event.target.value)
                  }
                />
              </Label>
            )}
          </div>
        );
      })}
    </div>
  );
};
