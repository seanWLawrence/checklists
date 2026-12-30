"use client";

import { AssetManager } from "@/components/asset-manager";
import { JournalAsset } from "../journal.types";

interface JournalAssetItem extends JournalAsset {
  previewUrl: string;
}

export const JournalAssetManager: React.FC<{
  name: string;
  recorderExtras?: React.ReactNode;
  recorderImportAction?: React.ReactNode;
  initialUploadedAssets: JournalAssetItem[];
  onTranscribeChangeAction?: (
    uploadedAsset: JournalAssetItem,
    transcription: {
      transcriptionStructured: string;
      transcriptionRaw: string;
    },
  ) => void;
  onTranscribingChangeAction?: (isTranscribing: boolean) => void;
  onUploadingChangeAction?: (isUploading: boolean) => void;
  onRecordedAudioAction?: (file: File, mode: "auto" | "skip") => void;
  onRecordingChangeAction?: (isRecording: boolean) => void;
}> = ({
  name,
  recorderExtras,
  recorderImportAction,
  initialUploadedAssets,
  onTranscribeChangeAction,
  onTranscribingChangeAction,
  onUploadingChangeAction,
  onRecordingChangeAction,
  onRecordedAudioAction,
}) => {
  return (
    <AssetManager
      name={name}
      initialUploadedAssets={initialUploadedAssets}
      onTranscribeChangeAction={
        onTranscribeChangeAction
          ? (uploadedAsset, transcription) =>
              onTranscribeChangeAction(
                uploadedAsset as JournalAssetItem,
                transcription,
              )
          : undefined
      }
      shouldEnableTranscription={true}
      shouldShowRecorder={true}
      recorderFirst
      recorderExtras={recorderExtras}
      recorderImportAction={recorderImportAction}
      multiple={true}
      onTranscribingChangeAction={onTranscribingChangeAction}
      onUploadingChangeAction={onUploadingChangeAction}
      onRecordedAudioAction={onRecordedAudioAction}
      onRecordingChangeAction={onRecordingChangeAction}
    />
  );
};
