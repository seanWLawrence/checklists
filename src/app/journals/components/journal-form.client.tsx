"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/button";
import { Mic, FileAudio, PencilLine, Activity, ListChecks } from "lucide-react";
import { useUnsavedChangesConfirmation } from "@/hooks/use-unsaved-changes-confirmation";
import { prettyDate } from "../lib/pretty-date.lib";
import type { JournalEntryFocus } from "../lib/journal-entry-focus";
import { JournalActivityGroup } from "./journal-activity-group";
import { putQueuedJournal } from "../lib/journal-audio-storage";
import { downloadJournalFile } from "../lib/download-journal-file";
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

const subscribeToAudioCapability = () => () => {};
const supportsLocalAudioSaves = () => {
  try {
    return typeof window !== "undefined" && !!window.indexedDB;
  } catch {
    return false;
  }
};
const getServerAudioCapability = () => false;

interface SortedAssetItem extends JournalAsset {
  previewUrl: string;
}

export const JournalFormClient: React.FC<{
  journal?: Journal;
  sortedAssets: SortedAssetItem[];
  username: string;
  focus?: JournalEntryFocus;
  today?: boolean;
}> = ({ journal, sortedAssets, username, focus, today }) => {
  const router = useRouter();
  const canQueueAudio = useSyncExternalStore(
    subscribeToAudioCapability,
    supportsLocalAudioSaves,
    getServerAudioCapability,
  );
  const audioRef = useRef<QueuedAudio[]>([]);
  const committing = useRef(false);
  const importRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const initialFields = useRef<string | null>(null);
  const didFocus = useRef(false);
  const [audio, setAudio] = useState<QueuedAudio[]>([]);
  const [audioError, setAudioError] = useState("");
  const [localSaveFailed, setLocalSaveFailed] = useState(false);
  const [savingOnDevice, setSavingOnDevice] = useState(false);
  const [savingToServer, startSavingToServer] = useTransition();
  const [saveError, setSaveError] = useState("");

  const addAudio = (file: File, transcriptionMode: "auto" | "skip") => {
    if (!file.size) return;
    audioRef.current = [...audioRef.current, { file, transcriptionMode }];
    setAudio(audioRef.current);
    setAudioError("");
    setLocalSaveFailed(false);
  };

  const removeAudio = (index: number) => {
    audioRef.current = audioRef.current.filter((_, i) => i !== index);
    setAudio(audioRef.current);
  };
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    if (formRef.current && initialFields.current === null) {
      initialFields.current = JSON.stringify(Array.from(new FormData(formRef.current).entries()));
    }
  }, []);

  useUnsavedChangesConfirmation({
    formRef,
    getIsDirty: () => {
      if (audioRef.current.length > 0 || isRecording || isTranscribing || isUploading || savingOnDevice) return true;
      if (!formRef.current || initialFields.current === null) return false;
      return JSON.stringify(Array.from(new FormData(formRef.current).entries())) !== initialFields.current;
    },
  });

  useEffect(() => {
    if (!focus || didFocus.current) return;
    if (focus === "import" && !canQueueAudio) return;
    const section = document.getElementById(focus === "write" ? "journal-writing" : "journal-voice");
    if (!section) return;
    didFocus.current = true;
    section.scrollIntoView?.({ block: "start" });
    if (focus === "write") section.querySelector("textarea")?.focus({ preventScroll: true });
    if (focus === "import") document.getElementById("journal-import-audio")?.focus({ preventScroll: true });
  }, [focus, canQueueAudio]);

  const jumpTo = (target: string) => {
    document.getElementById(target)?.scrollIntoView?.({ block: "start" });
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (committing.current || savingToServer) return;
    if (!canQueueAudio && !audioRef.current.length) {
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
    setLocalSaveFailed(false);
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
        setLocalSaveFailed(true);
        setAudioError("Couldn’t save on this device. Keep this page open, or download the recording before leaving.");
      }
    })();
  };

  return (
    <div className="min-w-0 space-y-4 md:space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-link">{journal ? "Editing entry" : "Daily journal"}</p>
          <Heading level={1}>{journal ? prettyDate(journal.createdAtLocal) : today ? "Today’s journal" : "New journal"}</Heading>
          <p className="text-sm text-muted-foreground">Record a thought, write freely, or check in with yourself.</p>
        </div>
        {journal && <DeleteJournalForm journal={journal} />}
      </header>

      <form
        ref={formRef}
        method="post"
        className="space-y-4 md:space-y-5"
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

        <div className="flex flex-wrap items-end justify-between gap-3">
          <Label label="Journal date" className="max-w-48">
            <JournalDateInput name="createdAtLocal" required defaultValue={journal?.createdAtLocal} />
          </Label>
          <nav aria-label="Jump to section" className="flex flex-wrap gap-1">
            <Button variant="ghost" onClick={() => jumpTo("journal-voice")}><Mic aria-hidden="true" /> Voice</Button>
            <Button variant="ghost" onClick={() => jumpTo("journal-ratings")}><Activity aria-hidden="true" /> Check-in</Button>
            <Button variant="ghost" onClick={() => jumpTo("journal-writing")}><PencilLine aria-hidden="true" /> Write</Button>
            <Button variant="ghost" onClick={() => jumpTo("journal-activities")}><ListChecks aria-hidden="true" /> Activities</Button>
          </nav>
        </div>

        <JournalFormAssetsAndContent
          initialContent={journal?.entry.content ?? ""}
          initialTranscriptionRaw={journal?.entry.transcriptionRaw ?? ""}
          contentPlaceholder={DEFAULT_TEMPLATE}
          initialAssets={sortedAssets}
          onTranscribingChangeAction={setIsTranscribing}
          onUploadingChangeAction={setIsUploading}
          onRecordingChangeAction={setIsRecording}
          onRecordedAudioAction={canQueueAudio ? addAudio : undefined}
          afterVoice={
            <section id="journal-ratings" className="scroll-mt-24">
              <Fieldset legend="Daily check-in">
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                  {JOURNAL_RATING_FIELDS.map(({ formName, key, label }) => (
                    <Slider
                      key={formName}
                      label={`${label} (low to high)`}
                      name={formName}
                      defaultValue={journal?.checkIn.ratings?.[key] ?? 3}
                      required
                    />
                  ))}
                </div>
              </Fieldset>
            </section>
          }
          recordingExtras={
            <div className="space-y-2">
              {(canQueueAudio || audio.length > 0) && (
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
                  <Button id="journal-import-audio" type="button" variant="outline" disabled={savingOnDevice} onClick={() => importRef.current?.click()}>
                    <FileAudio aria-hidden="true" /> Import audio to transcribe
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    For locked-screen recording on iPhone, record in Voice Memos, save to Files, then import here.
                  </p>
                  {audio.map(({ file, transcriptionMode }, index) => (
                    <div key={index} className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 p-2 text-sm">
                      <span className="min-w-0 flex-1 break-all">{file.name}<span className="block text-xs text-muted-foreground">{transcriptionMode === "auto" ? "Transcribe after save" : "Audio only"}</span></span>
                      {localSaveFailed && (
                        <Button type="button" variant="outline" onClick={() => downloadJournalFile(file)}>
                          Download audio
                        </Button>
                      )}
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

        <section id="journal-activities" className="scroll-mt-24 space-y-3">
          <div className="space-y-1">
            <Heading level={2}>Activities</Heading>
            <p className="text-sm text-muted-foreground">Tap a level for each activity. Everything is optional.</p>
          </div>
          {JOURNAL_ACTIVITY_GROUPS.map((group) => (
            <Fieldset key={group.key} legend={group.label}>
              <JournalActivityGroup group={group} checkIn={journal?.checkIn} />
            </Fieldset>
          ))}
        </section>

        <div className="sticky bottom-[var(--mobile-nav-clearance)] z-10 flex w-full flex-wrap items-center justify-end gap-3 rounded-lg bg-background/95 px-1 py-2 backdrop-blur">
          {audio.length > 0 && <span className="mr-auto text-xs text-muted-foreground">{audio.length} {audio.length === 1 ? "recording" : "recordings"} ready to save</span>}
          {saveError && <p role="alert" className="text-sm text-rose-600">{saveError}</p>}
          <SubmitButton type="submit" variant="primary" className="min-w-24" disabled={savingOnDevice || savingToServer}>
            {savingOnDevice ? "Saving on device…" : savingToServer ? "Saving…" : "Save"}
          </SubmitButton>
        </div>
      </form>
    </div>
  );
};
