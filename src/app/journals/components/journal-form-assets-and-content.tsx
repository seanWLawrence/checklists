"use client";

import { useId, useMemo, useState } from "react";
import { Button } from "@/components/button";
import { Card } from "@/components/ui/card";
import { ChevronDown, ChevronUp } from "lucide-react";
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
      <Fieldset legend="Voice & attachments" className="w-full">
        <p className="text-xs text-muted-foreground">Capture thoughts now, then save when you’re ready.</p>
        <JournalAssetManager
          name={assetsName}
          recorderExtras={recordingExtras}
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
        <Card className="gap-2 p-3 md:p-4">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Journal</h2>
            <Button
              type="button"
              variant="ghost"
              aria-expanded={isContentExpanded}
              aria-controls={`${contentTextareaId}-panel`}
              onClick={() => setIsContentExpanded((current) => !current)}
            >
              {isContentExpanded ? "Collapse" : "Expand"}
              {isContentExpanded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
            </Button>
          </div>
          <div id={`${contentTextareaId}-panel`} hidden={!isContentExpanded}>
            <Label label="Your thoughts">
              <Textarea
                id={contentTextareaId}
                name={contentName}
                value={contentValue}
                onChange={(event) => setContent(event.target.value)}
                placeholder={contentPlaceholder}
                rows={4}
                className="w-full max-w-none resize-y pointer-fine:md:min-h-40 pointer-fine:md:text-sm/relaxed"
              />
            </Label>
          </div>
          <input
            type="hidden"
            name={transcriptionRawName}
            value={transcriptionRaw}
            readOnly
          />
        </Card>
      </section>
    </>
  );
};
