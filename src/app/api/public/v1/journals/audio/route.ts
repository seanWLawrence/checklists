import { Buffer } from "node:buffer";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { CreatedAtLocal } from "@/app/journals/journal.types";
import { appendJournalVoiceMemo, MAX_VOICE_MEMO_BYTES } from "@/app/journals/model/append-journal-voice-memo.model";
import { logger } from "@/lib/logger";
import { authorizePublicApiRequest } from "../../lib/authorize-public-api-request";

const audioTypes = new Set(["", "audio/mp4", "audio/x-m4a", "audio/m4a", "application/octet-stream"]);

export async function POST(request: NextRequest) {
  const auth = await authorizePublicApiRequest({ request, requiredScope: "journals:upload-audio" });
  if (!auth.ok) return auth.response;

  if (!/^multipart\/form-data(?:;|$)/i.test(request.headers.get("content-type") ?? "")) {
    return NextResponse.json({ error: "Use a multipart form with date and audio fields." }, { status: 415 });
  }
  const tooLarge = () => NextResponse.json({ error: "Audio must be 4 MB or smaller." }, { status: 413 });
  if (Number(request.headers.get("content-length")) > 4_100_000) return tooLarge();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form." }, { status: 400 });
  }
  const dates = form.getAll("date");
  const files = form.getAll("audio");
  const date = CreatedAtLocal.decode(dates[0]);
  if (dates.length !== 1 || date.isLeft()) {
    return NextResponse.json({ error: "Provide one local date in YYYY-MM-DD format." }, { status: 400 });
  }

  const file = files[0];
  if (files.length !== 1 || !(file instanceof File) || !file.size) {
    return NextResponse.json({ error: "Provide one nonempty audio file." }, { status: 400 });
  }
  if (file.size > MAX_VOICE_MEMO_BYTES) return tooLarge();
  if (!audioTypes.has(file.type.toLowerCase()) || !/\.m4a$/i.test(file.name)) {
    return NextResponse.json({ error: "Use an M4A voice memo." }, { status: 415 });
  }
  const body = Buffer.from(await file.arrayBuffer());
  const boxSize = body.length >= 16 ? body.readUInt32BE(0) : 0;
  if (boxSize < 16 || boxSize > body.length || body.toString("ascii", 4, 8) !== "ftyp") {
    return NextResponse.json({ error: "The audio does not look like an M4A file." }, { status: 415 });
  }

  const createdAtLocal = date.unsafeCoerce();
  try {
    const result = await appendJournalVoiceMemo({ user: auth.user, date: createdAtLocal, body });
    if (result === "conflict") {
      return NextResponse.json({ error: "The journal changed while saving. Retry with the same audio." }, { status: 409 });
    }
    try {
      revalidatePath("/journals");
      revalidatePath(`/journals/${createdAtLocal}`);
      revalidatePath(`/journals/${createdAtLocal}/edit`);
    } catch {
      // A cache invalidation issue cannot undo a committed journal upload.
      logger.warn("Voice memo saved, but journal cache invalidation failed");
    }
    return NextResponse.json({
      date: createdAtLocal,
      journalUrl: `/journals/${createdAtLocal}`,
      alreadySaved: result === "already-saved",
    }, { status: result === "saved" ? 201 : 200 });
  } catch {
    // Never log a memo, file name, credentials, or an upstream response.
    logger.warn("Journal voice memo could not be saved");
    return NextResponse.json({ error: "Could not save the memo. Keep the file and retry." }, { status: 503 });
  }
}
