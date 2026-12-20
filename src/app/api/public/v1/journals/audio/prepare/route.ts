import { NextRequest, NextResponse } from "next/server";
import { Codec, unknown } from "purify-ts/Codec";
import {
  MAX_DIRECT_AUDIO_BYTES, prepareJournalAudio,
} from "@/app/journals/model/journal-audio-direct-upload.model";
import { CreatedAtLocal } from "@/app/journals/journal.types";
import { logger } from "@/lib/logger";
import { authorizePublicApiRequest } from "../../../lib/authorize-public-api-request";

const PrepareBody = Codec.interface({ date: CreatedAtLocal, sizeBytes: unknown });

export async function POST(request: NextRequest) {
  const auth = await authorizePublicApiRequest({ request, requiredScope: "journals:upload-audio" });
  if (!auth.ok) return auth.response;
  if (Number(request.headers.get("content-length")) > 4096) {
    return NextResponse.json({ error: "The request must only contain date and sizeBytes." }, { status: 400 });
  }
  const parsed = PrepareBody.decode(await request.json().catch(() => null));
  if (parsed.isLeft()) {
    return NextResponse.json({ error: "Send the local date in YYYY-MM-DD format and sizeBytes as an exact byte count." }, { status: 400 });
  }
  const { date, sizeBytes } = parsed.unsafeCoerce();
  const length = typeof sizeBytes === "number" ? sizeBytes
    : typeof sizeBytes === "string" && /^[0-9]{1,12}$/.test(sizeBytes) ? Number(sizeBytes) : NaN;
  if (!Number.isSafeInteger(length) || length < 16) {
    return NextResponse.json({ error: "sizeBytes must be an exact positive byte count for an M4A file." }, { status: 400 });
  }
  if (length > MAX_DIRECT_AUDIO_BYTES) {
    return NextResponse.json({ error: "Audio must be 128 MB or smaller." }, { status: 413 });
  }
  try {
    const result = await prepareJournalAudio({ user: auth.user, date, sizeBytes: length });
    if (!result.ok) {
      return NextResponse.json({ error: "Too many audio upload attempts. Keep the file and wait before trying again." }, {
        status: 429, headers: { "Retry-After": String(result.retryAfter) },
      });
    }
    return NextResponse.json(result.upload, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    logger.warn("Journal audio upload could not be prepared");
    return NextResponse.json({ error: "Could not prepare the upload. Keep the memo and try again." }, { status: 503 });
  }
}
