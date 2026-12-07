"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { runTranscription } from "@/hooks/use-transcription";
import { uploadAsset } from "@/lib/upload-asset";
import { saveQueuedJournalAction } from "../actions/save-queued-journal.action";
import { useJournalAudioPreview } from "../lib/journal-audio-preview";
import { advanceQueuedJournal, type QueuedJournal } from "../lib/journal-audio-outbox";
import { getQueuedJournals, putQueuedJournal, removeQueuedJournal, subscribeToQueuedJournals } from "../lib/journal-audio-storage";

const errorMessages = {
  conflict: "This journal changed before the recording finished. Download the audio and add it to the current entry.",
  invalid: "This draft couldn't be saved. Download the audio before making another entry.",
  "sign-in": "Sign back in to finish this save.",
  error: "Couldn't save the journal. Retry when you're back online.",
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
  const refreshRequested = useRef(false);
  const [drafts, setDrafts] = useState<QueuedJournal[]>([]);
  const [saved, setSaved] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    if (!("indexedDB" in window)) return;
    let active = true;

    async function run() {
      if (!active || document.visibilityState !== "visible") return;
      if (busy.current) {
        refreshRequested.current = true;
        return;
      }
      busy.current = true;

      const work = async () => {
        if (!active) return;
        const waiting = await getQueuedJournals(username);
        setDrafts(waiting);
        for (const draft of waiting) {
          if (!active || !navigator.onLine || document.visibilityState !== "visible") break;
          if (draft.error) continue;

          const completed = await advanceQueuedJournal({
            draft,
            put: putQueuedJournal,
            async upload({ file }) {
              const result = await uploadAsset(file, { expectedUsername: username }).run();
              if (result.isLeft()) throw new Error("Couldn't upload. Your audio is still on this device.");
              return {
                filename: result.unsafeCoerce().filename,
                caption: file.name,
                variant: "audio",
                fileSizeBytes: file.size,
                transcriptionMetadata: undefined,
              };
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
              setSaved(true);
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
        if (refreshRequested.current) {
          refreshRequested.current = false;
          void run();
        }
      }
    }

    const handle = () => { void run(); };
    const unsubscribe = subscribeToQueuedJournals(handle);
    window.addEventListener("online", handle);
    window.addEventListener("pageshow", handle);
    document.addEventListener("visibilitychange", handle);
    handle();
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener("online", handle);
      window.removeEventListener("pageshow", handle);
      document.removeEventListener("visibilitychange", handle);
    };
  }, [router, username]);

  if (!storageError && !drafts.length && !saved) return null;

  return (
    <aside className="space-y-2 px-5 py-2 text-sm" aria-label="Journal recording saves">
      {saved && <p role="status">Journal recording saved.</p>}
      {storageError && <p role="alert">Couldn’t read recordings saved on this device.</p>}
      {drafts.map((draft) => {
        const date = draft.fields.find(([key]) => key === "createdAtLocal")?.[1];
        return (
          <div key={draft.id} className="max-w-prose space-y-1 rounded border border-zinc-300 p-2">
            <p role="status">
              <strong>{date} journal:</strong>{" "}
              {draft.error ?? "Saved on this device. Uploading and processing when Checklists is open and online."}
            </p>
            <div className="flex flex-wrap gap-2">
              {draft.error && (
                <>
                <Button type="button" variant="outline" onClick={() => {
                  void putQueuedJournal({ ...draft, error: undefined }, true).catch(() => setStorageError(true));
                }}>
                  Retry
                </Button>
                <Button type="button" variant="ghost" onClick={() => {
                  download(new File([JSON.stringify({ fields: draft.fields, transcripts: draft.audio.map(({ transcript }) => transcript) }, null, 2)], `journal-${date ?? "draft"}.json`, { type: "application/json" }));
                }}>
                  Download journal draft
                </Button>
                </>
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
