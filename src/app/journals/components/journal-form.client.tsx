"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/button";
import { putQueuedJournal } from "../lib/journal-audio-storage";
import { setJournalAudioPreview, useJournalAudioPreview } from "../lib/journal-audio-preview";
import type { QueuedAudio } from "../lib/journal-audio-outbox";
import { SubmitButton } from "@/components/submit-button";
import { Heading } from "@/components/heading";
import { Journal, JournalAsset } from "../journal.types";
import { Label } from "@/components/label";
import { JournalDateInput } from "./journal-date-input";
import { DeleteJournalForm } from "../[createdAtLocal]/edit/delete-journal-form";
import { createJournalAction } from "../actions/create-journal.action";
import { updateJournalAction } from "../actions/update-journal.action";
import { Fieldset } from "@/components/fieldset";
import { JournalFormAssetsAndContent } from "./journal-form-assets-and-content";
import {
  JOURNAL_ACTIVITY_AMOUNT_OPTIONS,
  JOURNAL_ACTIVITY_GROUPS,
  JOURNAL_RATING_FIELDS,
} from "../lib/journal-check-in";

const DEFAULT_TEMPLATE =
  "## Dreams" +
  "\n\n" +
  "## How I'm feelin" +
  "\n\n" +
  "## If today was my last day alive?" +
  "\n\n" +
  "## Highlights of the day" +
  "\n\n" +
  "## What did I learn?";

interface SortedAssetItem extends JournalAsset {
  previewUrl: string;
}

export const JournalFormClient: React.FC<{
  journal?: Journal;
  sortedAssets: SortedAssetItem[];
  username: string;
}> = ({ journal, sortedAssets, username }) => {
  const router = useRouter();
  const previewEnabled = useJournalAudioPreview(username) === "enabled";
  const audioRef = useRef<QueuedAudio[]>([]);
  const committing = useRef(false);
  const importRef = useRef<HTMLInputElement>(null);
  const [audio, setAudio] = useState<QueuedAudio[]>([]);
  const [audioError, setAudioError] = useState("");
  const [savingOnDevice, setSavingOnDevice] = useState(false);
  const [savingToServer, startSavingToServer] = useTransition();
  const [saveError, setSaveError] = useState("");

  const addAudio = (file: File, transcriptionMode: "auto" | "skip") => {
    if (!file.size) return;
    audioRef.current = [...audioRef.current, { file, transcriptionMode }];
    setAudio(audioRef.current);
    setAudioError("");
  };

  const removeAudio = (index: number) => {
    audioRef.current = audioRef.current.filter((_, i) => i !== index);
    setAudio(audioRef.current);
  };
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (committing.current || savingToServer) return;
    if (!previewEnabled && !audioRef.current.length) {
      if ((isRecording || isTranscribing || isUploading) && !window.confirm("Are you sure?")) return;
    } else if (isRecording) {
      setAudioError("Tap Finish and wait for the recording to appear before saving.");
      return;
    } else if (!audioRef.current.length &&
      (isTranscribing || isUploading) && !window.confirm("An attachment is still processing. Save without it?")) {
      return;
    }

    if (!audioRef.current.length) {
      const form = new FormData(event.currentTarget);
      setSaveError("");
      startSavingToServer(async () => {
        try {
          const result = await (journal ? updateJournalAction(form) : createJournalAction(form));
          if (typeof result === "object") {
            router.push(`/journals/${result.date}`);
            return;
          }
          setSaveError(result === "conflict"
            ? "A journal already exists for that date or changed while this form was open. Copy your edits before reopening the journal."
            : "Couldn’t save the journal. Your edits are still here.");
        } catch {
          setSaveError("Couldn’t confirm the save. Your edits are still here.");
        }
      });
      return;
    }
    if (isTranscribing || isUploading) {
      setAudioError("A separate attachment is processing. Finish or remove it before saving this recording.");
      return;
    }

    const form = new FormData(event.currentTarget);
    if (journal && form.get("createdAtLocal") !== journal.createdAtLocal) {
      setAudioError("Save the journal date change separately before adding a recording.");
      return;
    }
    const fields: [string, string][] = [];
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") fields.push([key, value]);
    }

    committing.current = true;
    setSavingOnDevice(true);
    setAudioError("");
    void (async () => {
      try {
        await putQueuedJournal({
          id: crypto.randomUUID(),
          username,
          fields,
          audio: audioRef.current,
        }, true);
        router.push("/journals");
      } catch {
        committing.current = false;
        setSavingOnDevice(false);
        setAudioError("Couldn’t save on this device. Keep this page open and try again.");
      }
    })();
  };

  return (
    <div className="space-y-2 max-w-prose">
      <div className="flex space-x-1 items-center">
        <Heading level={1}>{journal ? "Edit" : "New"} journal</Heading>

        {journal && <DeleteJournalForm journal={journal} />}
      </div>

      <form
        method="post"
        className="space-y-2"
        onSubmit={onSubmit}
      >
        {journal && (
          <input
            name="metadata"
            type="hidden"
            value={JSON.stringify({
              id: journal.id,
              createdAtIso: journal.createdAtIso,
              updatedAtIso: journal.updatedAtIso,
              user: journal.user,
            })}
            readOnly
            required
          />
        )}

        {journal && (
          <input
            name="existingCreatedAtLocal"
            type="hidden"
            value={journal.createdAtLocal}
            readOnly
            required
          />
        )}

        <JournalFormAssetsAndContent
          initialContent={journal?.entry.content ?? ""}
          initialTranscriptionRaw={journal?.entry.transcriptionRaw ?? ""}
          contentPlaceholder={DEFAULT_TEMPLATE}
          initialAssets={sortedAssets}
          onTranscribingChangeAction={setIsTranscribing}
          onUploadingChangeAction={setIsUploading}
          onRecordingChangeAction={setIsRecording}
          onRecordedAudioAction={previewEnabled ? addAudio : undefined}
          recordingExtras={
            <div className="space-y-2 border-t border-border pt-3">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={previewEnabled}
                  disabled={isRecording || isUploading || isTranscribing || audio.length > 0 || savingOnDevice}
                  onCheckedChange={(enabled) => {
                    if (!setJournalAudioPreview(username, enabled)) setAudioError("Audio preview isn’t available on this device.");
                    else setAudioError("");
                  }}
                />
                Try faster audio saves on this device
              </label>
              {(previewEnabled || audio.length > 0) && (
                <div className="space-y-2">
                  <input
                    ref={importRef}
                    type="file"
                    accept="audio/*,.m4a,.wav,.mp3,.webm,.ogg"
                    hidden
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (!file) return;
                      const format = /\.m4a$/i.test(file.name) ? "audio/mp4" : file.type;
                      if (!format.startsWith("audio/")) {
                        setAudioError("Choose an audio file, such as a Voice Memo.");
                        return;
                      }
                      addAudio(format === file.type ? file : new File([file], file.name, { type: format }), "auto");
                    }}
                  />
                  <Button type="button" variant="outline" disabled={savingOnDevice} onClick={() => importRef.current?.click()}>
                    Import audio to transcribe
                  </Button>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    For locked-screen recording on iPhone, record in Voice Memos, save to Files, then import here.
                  </p>
                  {audio.map(({ file, transcriptionMode }, index) => (
                    <div key={index} className="flex flex-wrap items-center gap-2 text-sm">
                      <span>{file.name} · {transcriptionMode === "auto" ? "Transcribe after save" : "Audio only"}</span>
                      <Button type="button" variant="ghost" disabled={savingOnDevice} onClick={() => removeAudio(index)}>
                        Remove
                      </Button>
                    </div>
                  ))}
                  {audio.length > 0 && (
                    <p className="text-sm">Save keeps your recording on this device first. If iOS pauses it, processing resumes when you reopen Checklists online.</p>
                )}
              </div>
              )}
              {audioError && <p role="alert" className="text-sm text-rose-600">{audioError}</p>}
            </div>
          }
        />

        <Fieldset legend="Date">
          <Label label="Journal date" className="max-w-min">
            <JournalDateInput
              name="createdAtLocal"
              required
              defaultValue={journal?.createdAtLocal}
            />
          </Label>
        </Fieldset>

        <Fieldset legend={"Ratings"}>
          {JOURNAL_RATING_FIELDS.map(({ formName, key, label }) => (
            <Label key={formName} label={`${label} (low to high)`}>
              <input
                type="range"
                name={formName}
                min="1"
                max="5"
                defaultValue={journal?.checkIn.ratings?.[key] ?? 3}
                className="block w-full min-w-0 accent-blue-500"
                required
              />
            </Label>
          ))}
        </Fieldset>

        {JOURNAL_ACTIVITY_GROUPS.map((group) => (
          <Fieldset key={group.key} legend={group.label}>
            <div className="grid grid-cols-1 gap-3">
              {group.fields.map((field) => {
                const groupValues = journal?.checkIn[group.key] as
                  | Record<string, string | undefined>
                  | undefined;
                const selectedValue = groupValues?.[field.key] ?? "";

                return (
                  <div
                    key={field.formName}
                    className="space-y-2 rounded border border-zinc-300 p-3 dark:border-zinc-700"
                  >
                    <p className="text-xs text-zinc-600 dark:text-zinc-300">
                      {field.label}
                    </p>

                    <div className="flex flex-wrap gap-3">
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="radio"
                          name={field.formName}
                          value=""
                          defaultChecked={selectedValue === ""}
                          className="accent-blue-500"
                        />
                        <span>None</span>
                      </label>

                      {JOURNAL_ACTIVITY_AMOUNT_OPTIONS.map((value) => (
                        <label
                          key={value}
                          className="flex items-center gap-2 text-xs"
                        >
                          <input
                            type="radio"
                            name={field.formName}
                            value={value}
                            defaultChecked={selectedValue === value}
                            className="accent-blue-500"
                          />
                          <span>
                            {value === "some"
                              ? "Some"
                              : value === "aLot"
                                ? "A lot"
                                : "Medium"}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Fieldset>
        ))}

        <div className="sticky bottom-[var(--mobile-nav-clearance)] z-10 flex w-full max-w-prose justify-end border-t border-border bg-background/95 py-2 backdrop-blur">
          {saveError && <p role="alert" className="text-sm text-rose-600">{saveError}</p>}
          <SubmitButton type="submit" variant="primary" className="h-11 min-w-24" disabled={savingOnDevice || savingToServer}>
            {savingOnDevice ? "Saving on device…" : savingToServer ? "Saving…" : "Save"}
          </SubmitButton>
        </div>
      </form>
    </div>
  );
};
