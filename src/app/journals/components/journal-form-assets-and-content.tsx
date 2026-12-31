"use client";

import { useId, useMemo, useState } from "react";
import { Button } from "@/components/button";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Textarea } from "@/components/textarea";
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
  recordingImportAction?: React.ReactNode;
  afterVoice?: React.ReactNode;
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
  recordingImportAction,
  afterVoice,
  onTranscribingChangeAction,
  onUploadingChangeAction,
  onRecordingChangeAction,
  onRecordedAudioAction,
}) => {
  const [content, setContent] = useState(initialContent);
  const [transcriptionRaw, setTranscriptionRaw] = useState(
    initialTranscriptionRaw,
  );
  const [isContentExpanded, setIsContentExpanded] = useState(true);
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
      <section id="journal-voice" className="scroll-mt-24">
      <Fieldset appearance="plain" legend="Voice & attachments" legendClassName="sr-only" className="w-full">
        <JournalAssetManager
          name={assetsName}
          recorderExtras={recordingExtras}
          recorderImportAction={recordingImportAction}
          initialUploadedAssets={initialAssets}
          onTranscribeChangeAction={onTranscribeChange}
          onTranscribingChangeAction={onTranscribingChangeAction}
          onUploadingChangeAction={onUploadingChangeAction}
          onRecordedAudioAction={onRecordedAudioAction}
          onRecordingChangeAction={onRecordingChangeAction}
        />
      </Fieldset>
      </section>

      {afterVoice}

      <section id="journal-writing" className="scroll-mt-24">
        <div className="flex min-w-0 flex-col gap-2">
          <h2>
            <Button
              type="button"
              variant="ghost"
              aria-label={isContentExpanded ? "Collapse journal" : "Expand journal"}
              aria-expanded={isContentExpanded}
              aria-controls={`${contentTextareaId}-panel`}
              className="w-full justify-between border-0 px-0 text-sm font-semibold text-foreground hover:bg-transparent hover:text-muted-foreground dark:hover:bg-transparent aria-expanded:bg-transparent aria-expanded:text-foreground aria-expanded:hover:text-muted-foreground active:not-aria-[haspopup]:translate-y-0"
              onClick={() => setIsContentExpanded((current) => !current)}
            >
              Journal
              {isContentExpanded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
            </Button>
          </h2>
          <div id={`${contentTextareaId}-panel`} hidden={!isContentExpanded}>
            <Textarea
              id={contentTextareaId}
              aria-label="Your thoughts"
              name={contentName}
              value={contentValue}
              onChange={(event) => setContent(event.target.value)}
              placeholder={contentPlaceholder}
              rows={8}
              className="w-full max-w-none resize-y pointer-fine:md:min-h-64 pointer-fine:md:text-sm/relaxed placeholder:text-xs placeholder:font-normal"
            />
          </div>
          <input
            type="hidden"
            name={transcriptionRawName}
            value={transcriptionRaw}
            readOnly
          />
        </div>
      </section>
    </>
  );
};
