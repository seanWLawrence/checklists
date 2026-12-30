"use client";

import { useState } from "react";
import { Audio } from "@/components/audio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Download, Ellipsis, FileAudio, PencilLine, Trash2 } from "lucide-react";
import type { AssetItemWithPreview } from "@/components/assets/asset.types";

type TranscribeStatus = "idle" | "loading" | "done" | "error";

export function JournalAudioAssetRow({
  asset,
  fileSize,
  transcribeStatus,
  onTranscribeAction,
  onRemoveAction,
  onCaptionChangeAction,
}: {
  asset: AssetItemWithPreview;
  fileSize?: string;
  transcribeStatus?: TranscribeStatus;
  onTranscribeAction?: () => void;
  onRemoveAction?: () => void;
  onCaptionChangeAction?: (caption: string) => void;
}) {
  const [editingCaption, setEditingCaption] = useState(false);
  const title = asset.caption || asset.filename;
  const transcribed = Boolean(asset.transcriptionMetadata) || transcribeStatus === "done";
  const isLoading = transcribeStatus === "loading";
  const failed = transcribeStatus === "error";
  const status = isLoading ? "Transcribing…" : failed ? "Transcription failed" : transcribed ? "Transcribed" : "Audio only";

  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span className="min-w-0 break-all font-medium" title={asset.filename}>{title}</span>
          <span className={failed ? "text-destructive" : "text-muted-foreground"} role={isLoading || failed ? "status" : undefined}>{status}</span>
        </div>
        {onTranscribeAction && !isLoading && (!transcribed || failed) && (
          <Button type="button" variant="outline" onClick={onTranscribeAction}>
            {failed ? "Retry transcription" : "Transcribe"}
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon" aria-label={`Actions for ${title}`} />}>
            <Ellipsis aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem value="download" render={<a href={asset.previewUrl} download={asset.filename} target="_blank" rel="noreferrer" />}>
              <Download aria-hidden="true" /> Download{fileSize ? ` (${fileSize})` : ""}
            </DropdownMenuItem>
            {onCaptionChangeAction && (
              <DropdownMenuItem value="rename" onSelect={() => setEditingCaption(true)}>
                <PencilLine aria-hidden="true" /> Rename
              </DropdownMenuItem>
            )}
            {onTranscribeAction && transcribed && !isLoading && !failed && (
              <DropdownMenuItem value="transcribe" onSelect={onTranscribeAction}>
                <FileAudio aria-hidden="true" /> Transcribe again
              </DropdownMenuItem>
            )}
            {onRemoveAction && (
              <DropdownMenuItem value="remove" destructive onSelect={() => {
                if (window.confirm("Remove this recording?")) onRemoveAction();
              }}>
                <Trash2 aria-hidden="true" /> Remove
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Audio src={asset.previewUrl} />
      {editingCaption && onCaptionChangeAction && (
        <div className="flex items-center gap-2">
          <Input
            aria-label="Recording caption"
            value={asset.caption}
            onChange={(event) => onCaptionChangeAction(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === "Escape") {
                event.preventDefault();
                setEditingCaption(false);
              }
            }}
          />
          <Button type="button" variant="outline" onClick={() => setEditingCaption(false)}>Done</Button>
        </div>
      )}
    </div>
  );
}
