"use client";

import { useId, useMemo, useState } from "react";
import { Textarea } from "@/components/textarea";
import { Label } from "@/components/label";
import { Fieldset } from "@/components/fieldset";
import { JournalAsset } from "../journal.types";
import { mergeJournalContentByHeading } from "../lib/merge-journal-content-by-heading.lib";
import { JournalAssetManager } from "./journal-asset-manager";

interface AssetItem extends JournalAsset {
  previewUrl: string;
}

export const JournalFormAssetsAndContent: React.FC<{
  initialContent: string;
  initialTranscriptionRaw?: string;
  initialAssets: AssetItem[];
  contentName?: string;
  transcriptionRawName?: string;
  assetsName?: string;
  contentPlaceholder?: string;
  recordingExtras?: React.ReactNode;
  onTranscribingChangeAction?: (isTranscribing: boolean) => void;
  onUploadingChangeAction?: (isUploading: boolean) => void;
  onRecordedAudioAction?: (file: File, mode: "auto" | "skip") => void;
  onRecordingChangeAction?: (isRecording: boolean) => void;
}> = ({
  initialContent,
  initialTranscriptionRaw = "",
  initialAssets,
  contentName = "content",
  transcriptionRawName = "transcriptionRaw",
  assetsName = "assets",
  contentPlaceholder,
  recordingExtras,
  onTranscribingChangeAction,
  onUploadingChangeAction,
  onRecordingChangeAction,
  onRecordedAudioAction,
}) => {
  const [content, setContent] = useState(initialContent);
  const [transcriptionRaw, setTranscriptionRaw] = useState(
    initialTranscriptionRaw,
  );
  const [isContentExpanded, setIsContentExpanded] = useState(false);
  const contentTextareaId = useId();

  const onTranscribeChange = (
    asset: AssetItem,
    transcription: {
      transcriptionStructured: string;
      transcriptionRaw: string;
    },
  ) => {
    const structured = transcription.transcriptionStructured.trim();
    const raw = transcription.transcriptionRaw.trim();

    if (structured) {
      setContent((current) =>
        mergeJournalContentByHeading({
          current,
          incoming: structured,
        }),
      );
    }

    if (raw) {
      setTranscriptionRaw((current) => {
        const prefix = current.trim() ? `${current.trim()}\n\n` : "";
        return `${prefix}[${asset.filename}]\n${raw}`;
      });
    }
  };

  const contentValue = useMemo(() => content, [content]);

  return (
    <>
      <Fieldset legend="Voice & attachments" className="max-w-prose w-full">
        <JournalAssetManager
          name={assetsName}
          initialUploadedAssets={initialAssets}
          onTranscribeChangeAction={onTranscribeChange}
          onTranscribingChangeAction={onTranscribingChangeAction}
          onUploadingChangeAction={onUploadingChangeAction}
          onRecordedAudioAction={onRecordedAudioAction}
          onRecordingChangeAction={onRecordingChangeAction}
        />
        {recordingExtras}
      </Fieldset>

      <Fieldset
        legend={
          <div className="flex items-center gap-2">
            <span>Content</span>

            <button
              type="button"
              className="text-xs font-medium text-zinc-700 underline-offset-2 hover:underline dark:text-zinc-300"
              aria-expanded={isContentExpanded}
              aria-controls={contentTextareaId}
              onClick={() => setIsContentExpanded((current) => !current)}
            >
              {isContentExpanded ? "Collapse" : "Expand"}
            </button>
          </div>
        }
      >
        <div hidden={!isContentExpanded}>
          <Label label="Content">
            <Textarea
              id={contentTextareaId}
              name={contentName}
              value={contentValue}
              onChange={(event) => setContent(event.target.value)}
              placeholder={contentPlaceholder}
              rows={20}
            />
          </Label>
        </div>
        <input
          type="hidden"
          name={transcriptionRawName}
          value={transcriptionRaw}
          readOnly
        />
      </Fieldset>

    </>
  );
};
