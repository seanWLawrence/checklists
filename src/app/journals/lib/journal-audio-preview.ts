import { useSyncExternalStore } from "react";

const prefix = "checklists:journal-audio-preview:";
const changed = "journal-audio-preview-changed";
type Status = "off" | "enabled" | "paused";

const key = (username: string) => prefix + encodeURIComponent(username);

function getJournalAudioPreview(username: string): Status {
  try {
    const value = window.localStorage.getItem(key(username));
    return value === "enabled" || value === "paused" ? value : "off";
  } catch {
    return "off";
  }
}

export function setJournalAudioPreview(username: string, enabled: boolean) {
  try {
    if (enabled && !("indexedDB" in window)) return false;
    window.localStorage.setItem(key(username), enabled ? "enabled" : "paused");
    window.dispatchEvent(new Event(changed));
    return true;
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changed, listener);
    window.removeEventListener("storage", listener);
  };
}

export function useJournalAudioPreview(username: string) {
  return useSyncExternalStore(subscribe, () => getJournalAudioPreview(username), () => "off" as const);
}
