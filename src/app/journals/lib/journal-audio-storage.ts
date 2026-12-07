import type { QueuedJournal } from "./journal-audio-outbox";

const storeName = "journal-saves";
const changeEvent = "journal-audio-outbox-change";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("checklists-journal-audio", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Close the other Checklists tab and try again."));
  });
}

async function transaction<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const request = operation(tx.objectStore(storeName));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error ?? new Error("Couldn't save the recording on this device."));
      tx.onerror = () => reject(request.error ?? tx.error);
    });
  } finally {
    db.close();
  }
}

export async function getQueuedJournals(username: string) {
  const drafts = await transaction<QueuedJournal[]>("readonly", (s) => s.getAll());
  return drafts.filter((draft) => draft.username === username);
}

export async function putQueuedJournal(draft: QueuedJournal, notify = false) {
  await transaction("readwrite", (s) => s.put(draft));
  if (notify) window.dispatchEvent(new Event(changeEvent));
}

export async function removeQueuedJournal(id: string) {
  await transaction("readwrite", (s) => s.delete(id));
}

export async function updateFailedQueuedJournal({
  id,
  username,
  action,
}: Pick<QueuedJournal, "id" | "username"> & { action: "retry" | "discard" }) {
  // Read and change the same row in one transaction. A stale browser tab
  // must not delete an active retry, or resurrect a discarded draft.
  const draft = await transaction<QueuedJournal | undefined>("readwrite", (store) => {
    const request = store.get(id);
    request.addEventListener("success", () => {
      const current: QueuedJournal | undefined = request.result;
      if (current?.username !== username || !current.error) return;
      if (action === "discard") store.delete(id);
      else store.put({ ...current, error: undefined });
    });
    return request;
  });
  window.dispatchEvent(new Event(changeEvent));
  return draft?.username === username && Boolean(draft.error);
}

export function subscribeToQueuedJournals(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  return () => window.removeEventListener(changeEvent, listener);
}
