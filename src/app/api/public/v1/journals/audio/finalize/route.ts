import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { finalizeJournalAudio } from "@/app/journals/model/journal-audio-direct-upload.model";
import { logger } from "@/lib/logger";
import { authorizePublicApiRequest } from "../../../lib/authorize-public-api-request";

const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export async function POST(request: NextRequest) {
  const auth = await authorizePublicApiRequest({ request, requiredScope: "journals:upload-audio" });
  if (!auth.ok) return auth.response;
  const body = Number(request.headers.get("content-length")) > 4096 ? null : await request.json().catch(() => null);
  const id: unknown = body?.uploadId;
  if (typeof id !== "string" || !idPattern.test(id)) {
    return NextResponse.json({ error: "Provide the uploadId returned by prepare." }, { status: 400 });
  }
  try {
    const result = await finalizeJournalAudio({ user: auth.user, uploadId: id });
    switch (result.status) {
      case "unknown":
        return NextResponse.json({ error: "Upload session was not found or has expired." }, { status: 404 });
      case "incomplete":
        return NextResponse.json({ error: "Upload has not arrived yet. Finish uploading, then retry finalize." }, { status: 409 });
      case "mismatch":
        return NextResponse.json({ error: "The uploaded file did not match the expected M4A data and exact size." }, { status: 415 });
      case "conflict":
        return NextResponse.json({ error: "The journal changed while saving. Retry finalize using the same uploadId." }, { status: 409 });
      case "saved":
      case "already-saved": {
        const date = result.date;
        try {
          revalidatePath("/journals");
          revalidatePath(`/journals/${date}`);
          revalidatePath(`/journals/${date}/edit`);
        } catch {
          logger.warn("Journal audio saved, but cache invalidation failed");
        }
        return NextResponse.json({
          date, journalUrl: `/journals/${date}`, alreadySaved: result.status === "already-saved",
        }, { status: result.status === "saved" ? 201 : 200, headers: { "Cache-Control": "no-store" } });
      }
    }
  } catch {
    logger.warn("Journal audio upload could not be finalized");
    return NextResponse.json({ error: "Could not save the memo. Keep the file and retry finalize." }, { status: 503 });
  }
}
