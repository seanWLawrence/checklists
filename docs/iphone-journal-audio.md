# Journal audio on iPhone

**In the Checklists home-screen app:** open a journal and enable **Try faster audio saves on this device**. The switch is off by default and does not transfer to other devices. Turning it off restores the previous save flow; anything already queued can still finish. Tap **Finish**, then **Save**. Save stores the journal and its pending recordings on that device before leaving the form. It does not wait for upload, transcription, or AI analysis. A queue at the top of the app shows the pending entry and offers a download if a retry is needed. If iOS suspends Checklists mid-upload, reopen it while online. Transcription jobs already accepted by the backend can keep running independently.

Use the same Checklists account and device to resume. Don't clear the app's website data while an entry is waiting to sync. A queued edit will not replace a journal that was edited or deleted after the queued draft was created.

**To speak with the screen locked:** start recording in Apple's Voice Memos app. After recording, export the normal rendered recording to Files, then use **Import audio to transcribe** in the journal. This does not change the PWA recorder's existing pause-on-background behavior.

## Production opt-in smoke test

Use a throwaway journal entry on a physical iPhone with Checklists added to the home screen:

1. Finish a 20-second PWA recording. Press Save and lock immediately after the local-save status appears. Reopen the PWA; confirm upload resumes, and that the saved journal contains the exact clip once and has both the raw and structured transcription.
2. Repeat offline, terminate the PWA after saving, relaunch, and reconnect. Verify the draft survives and uploads once.
3. Repeat with a rendered Voice Memos M4A that includes audio spoken while locked. Verify playback and transcription.
4. For an existing entry, queue a draft while offline. Change the same entry from a second device and reconnect the first device. Confirm the newer entry remains unchanged and the queued clip can be downloaded.
5. Test two clips including one recorded without transcription. Start a second browser tab while processing and verify the journal contains both clips with one transcript.
6. Sign out while a draft is pending, then sign in to another account. Verify the other account doesn't show or upload that draft. Sign back in to recover it.

## Native follow-up

For a single start → lock → stop → save workflow without Voice Memos, use native AVAudioSession recording with the audio background mode, and write the recording to a file before creating a background URLSession upload task. The server should enqueue transcription automatically when it has verified the uploaded file, not depend on a foreground client polling or making a second request. Keep the recording locally until the server acknowledges it, and recover uploads after relaunch. Test interruptions and app force-quit separately from ordinary screen lock.
