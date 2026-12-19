"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { runTranscription } from "@/hooks/use-transcription";
import { uploadAsset } from "@/lib/upload-asset";
import { saveQueuedJournalAction } from "../actions/save-queued-journal.action";
import { useJournalAudioPreview } from "../lib/journal-audio-preview";
import { advanceQueuedJournal, type QueuedJournal } from "../lib/journal-audio-outbox";
import { getQueuedJournals, putQueuedJournal, removeQueuedJournal, subscribeToQueuedJournals, updateFailedQueuedJournal } from "../lib/journal-audio-storage";

const SAVED_NOTICE_MS = 6_000;
const UPLOAD_TIMEOUT_MS = 180_000;

const errorMessages = {
  conflict: "This journal changed before the recording finished. Download the audio and add it to the current entry.",
  invalid: "This draft couldn't be saved. Download the audio before making another entry.",
  "sign-in": "Sign back in to finish this save.",
  error: "Couldn't finish saving the journal. Your audio is still on this device. Tap Retry to try again.",
};

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function JournalAudioOutboxPreview({ username }: { username: string }) {
  const preview = useJournalAudioPreview(username);
  return preview === "off" ? null : <JournalAudioOutbox username={username} />;
}

function JournalAudioOutbox({ username }: { username: string }) {
  const router = useRouter();
  const busy = useRef(false);
  const refreshRequested = useRef<"auto" | "manual" | undefined>(undefined);
  const resume = useRef<() => void>(() => {});
  const [uploadingId, setUploadingId] = useState<string>();
  const [drafts, setDrafts] = useState<QueuedJournal[]>([]);
  const [savedNotice, setSavedNotice] = useState(0);
  const [storageError, setStorageError] = useState(false);
  const [actionError, setActionError] = useState<string>();

  useEffect(() => {
    if (!savedNotice) return;
    const timeout = window.setTimeout(() => setSavedNotice(0), SAVED_NOTICE_MS);
    return () => window.clearTimeout(timeout);
  }, [savedNotice]);

  async function updateFailedDraft(draft: QueuedJournal, action: "retry" | "discard") {
    if (action === "discard" && !window.confirm(
      "Discard this failed journal draft and its audio from this device? Download a copy first if you want to keep it. Any saved journal entry will stay unchanged.",
    )) return;

    setActionError(undefined);
    try {
      const changed = await updateFailedQueuedJournal({ id: draft.id, username, action });
      if (action === "discard" && changed) {
        setDrafts((current) => current.filter(({ id }) => id !== draft.id));
      }
    } catch {
      setActionError(action === "discard"
        ? "Couldn’t discard this draft. It’s still on this device."
        : "Couldn’t retry this draft. It’s still on this device.");
    }
  }

  useEffect(() => {
    if (!("indexedDB" in window)) return;
    let active = true;

    async function run(trigger: "auto" | "manual" = "auto") {
      if (!active || document.visibilityState !== "visible") return;
      if (busy.current) {
        if (refreshRequested.current !== "manual") refreshRequested.current = trigger;
        return;
      }
      busy.current = true;

      const work = async () => {
        if (!active) return;
        const waiting = await getQueuedJournals(username);
        setDrafts(waiting);
        for (const draft of waiting) {
          // The browser's connectivity hint can lag after an iOS network change.
          if (!active || document.visibilityState !== "visible" || (trigger === "auto" && !navigator.onLine)) break;
          if (draft.error) continue;

          const completed = await advanceQueuedJournal({
            draft,
            put: putQueuedJournal,
            async upload({ file }) {
              if (active) setUploadingId(draft.id);
              const controller = new AbortController();
              const timeout = window.setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);
              try {
                const result = await uploadAsset(file, {
                  expectedUsername: username,
                  signal: controller.signal,
                }).run();
                if (controller.signal.aborted) {
                  throw new Error("Upload timed out. Your audio is still on this device. Try again on a stable connection.");
                }
                if (result.isLeft()) throw new Error("Couldn't upload. Your audio is still on this device.");
                return {
                  filename: result.unsafeCoerce().filename,
                  caption: file.name,
                  variant: "audio",
                  fileSizeBytes: file.size,
                  transcriptionMetadata: undefined,
                };
              } finally {
                window.clearTimeout(timeout);
                if (active) setUploadingId(undefined);
              }
            },
            async transcribe(asset) {
              const result = await runTranscription({ filename: asset.filename, expectedUsername: username });
              if (result.isLeft()) throw new Error("Couldn't finish transcription. Your audio is safe.");
              const value = result.unsafeCoerce();
              return { metadata: value.metadata, raw: value.transcriptionRaw, structured: value.transcriptionStructured };
            },
            async save(form) {
              const status = await saveQueuedJournalAction({ username, id: draft.id, form });
              if (status !== "saved") throw new Error(errorMessages[status]);
            },
          });

          if (completed) {
            await removeQueuedJournal(draft.id);
            if (active) {
              setSavedNotice((notice) => notice + 1);
              router.refresh();
            }
          }
          if (active) setDrafts(await getQueuedJournals(username));
        }
      };

      try {
        if (navigator.locks) await navigator.locks.request("checklists-journal-audio", work);
        else await work();
        if (active) setStorageError(false);
      } catch {
        if (active) setStorageError(true);
      } finally {
        busy.current = false;
        const next = refreshRequested.current;
        refreshRequested.current = undefined;
        if (next) void run(next);
      }
    }

    const handle = () => { void run(); };
    resume.current = () => { void run("manual"); };
    const unsubscribe = subscribeToQueuedJournals(handle);
    window.addEventListener("focus", handle);
    window.addEventListener("online", handle);
    window.addEventListener("pageshow", handle);
    document.addEventListener("visibilitychange", handle);
    handle();
    return () => {
      active = false;
      resume.current = () => {};
      unsubscribe();
      window.removeEventListener("focus", handle);
      window.removeEventListener("online", handle);
      window.removeEventListener("pageshow", handle);
      document.removeEventListener("visibilitychange", handle);
    };
  }, [router, username]);

  if (!storageError && !actionError && !drafts.length && !savedNotice) return null;

  return (
    <aside className="space-y-2 px-5 py-2 text-sm" aria-label="Journal recording saves">
      {savedNotice > 0 && <p role="status">Journal recording saved.</p>}
      {storageError && <p role="alert">Couldn’t read recordings saved on this device.</p>}
      {actionError && <p role="alert">{actionError}</p>}
      {drafts.map((draft) => {
        const date = draft.fields.find(([key]) => key === "createdAtLocal")?.[1];
        const allUploaded = draft.audio.every(({ asset }) => !!asset);
        const readyToSave = draft.audio.every(({ transcriptionMode, transcript }) => transcriptionMode === "skip" || !!transcript);
        const uploading = uploadingId === draft.id;
        const waitingMessage = uploading
          ? "Uploading audio. Keep Checklists open until the upload finishes."
          : !allUploaded
          ? "Audio saved on this device. Upload resumes when Checklists is open and online."
          : readyToSave
            ? "Audio uploaded. Finishing the journal save when Checklists is open and online."
            : "Audio uploaded. Transcription and saving resume when Checklists is open and online.";
        return (
          <div key={draft.id} className="max-w-prose space-y-1 rounded border border-zinc-300 p-2">
            <p role="status">
              <strong>{date} journal:</strong>{" "}
              {draft.error ?? waitingMessage}
            </p>
            <div className="flex flex-wrap gap-2">
              {draft.error && (
                <>
                  <Button variant="outline" onClick={() => void updateFailedDraft(draft, "retry")}>
                    Retry
                  </Button>
                  <Button variant="ghost" onClick={() => {
                    download(new File([JSON.stringify({ fields: draft.fields, transcripts: draft.audio.map(({ transcript }) => transcript) }, null, 2)], `journal-${date ?? "draft"}.json`, { type: "application/json" }));
                  }}>
                    Download journal draft
                  </Button>
                  <Button
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => void updateFailedDraft(draft, "discard")}
                  >
                    Discard failed upload
                  </Button>
                </>
              )}
              {!draft.error && !uploading && (
                <Button type="button" variant="outline" onClick={() => resume.current()}>
                  Resume {allUploaded ? "save" : "upload"}
                </Button>
              )}
              {draft.audio.map(({file}, index) => (
                <Button key={index} type="button" variant="ghost" onClick={() => download(file)}>
                  Download {draft.audio.length === 1 ? "audio" : `audio ${index + 1}`}
                </Button>
              ))}
            </div>
          </div>
        );
      })}
    </aside>
  );
}
