import type { JournalAsset } from "../journal.types";
import { mergeJournalContentByHeading } from "./merge-journal-content-by-heading.lib";

export type QueuedAudio = {
  file: File;
  transcriptionMode: "auto" | "skip";
  asset?: JournalAsset;
  transcript?: { raw: string; structured: string };
};

export type QueuedJournal = {
  id: string;
  username: string;
  fields: [string, string][];
  audio: QueuedAudio[];
  error?: string;
};

export function compileQueuedJournal(draft: QueuedJournal): FormData {
  const form = new FormData();
  for (const [key, value] of draft.fields) form.append(key, value);
  const assets = JSON.parse(String(form.get("assets") ?? "[]")) as JournalAsset[];
  let content = String(form.get("content") ?? "");
  let raw = String(form.get("transcriptionRaw") ?? "").trim();

  for (const item of draft.audio) {
    if (!item.asset || (item.transcriptionMode === "auto" && !item.transcript)) {
      throw new Error("Recording is not ready to save.");
    }

    if (assets.some((asset) => asset.filename === item.asset?.filename)) continue;
    assets.push(item.asset);
    const structured = item.transcript?.structured.trim();
    if (structured) {
      content = mergeJournalContentByHeading({ current: content, incoming: structured });
    }
    const text = item.transcript?.raw.trim();
    if (text) raw = [raw, `[${item.asset.filename}]\n${text}`].filter(Boolean).join("\n\n");
  }

  form.set("assets", JSON.stringify(assets));
  form.set("content", content);
  form.set("transcriptionRaw", raw);
  return form;
}

export async function advanceQueuedJournal({
  draft,
  put,
  upload,
  transcribe,
  save,
}: {
  draft: QueuedJournal;
  put: (draft: QueuedJournal) => Promise<void>;
  upload: (item: QueuedAudio) => Promise<JournalAsset>;
  transcribe: (asset: JournalAsset) => Promise<{
    metadata: JournalAsset["transcriptionMetadata"];
    raw: string;
    structured: string;
  }>;
  save: (form: FormData) => Promise<void>;
}) {
  const work = { ...draft, audio: draft.audio.map((item) => ({ ...item })), error: undefined };
  try {
    for (const item of work.audio) {
      if (!item.asset) {
        item.asset = await upload(item);
        await put(work);
      }
      if (item.transcriptionMode === "auto" && !item.transcript) {
        const { metadata, raw, structured } = await transcribe(item.asset);
        item.asset = { ...item.asset, transcriptionMetadata: metadata };
        item.transcript = { raw, structured };
        await put(work);
      }
    }

    await save(compileQueuedJournal(work));
    return true;
  } catch (error) {
    await put({ ...work, error: error instanceof Error ? error.message : "Couldn't process the recording." });
    return false;
  }
}
