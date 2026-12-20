import { afterEach, expect, test, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { authorizePublicApiRequest } from "../../lib/authorize-public-api-request";
import { finalizeJournalAudio, prepareJournalAudio } from "@/app/journals/model/journal-audio-direct-upload.model";
import { POST as prepare } from "./prepare/route";
import { POST as finalize } from "./finalize/route";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("../../lib/authorize-public-api-request", () => ({ authorizePublicApiRequest: vi.fn() }));
vi.mock("@/app/journals/model/journal-audio-direct-upload.model", () => ({
  MAX_DIRECT_AUDIO_BYTES: 128_000_000, prepareJournalAudio: vi.fn(), finalizeJournalAudio: vi.fn(),
}));

const uploadId = "123e4567-e89b-42d3-a456-426614174000";
const date = "2026-12-20";
const account = { username: "test" };
const request = (path: string, data: unknown) => new NextRequest(`https://example.com/api/public/v1/journals/audio/${path}`, {
  headers: { Authorization: "Bearer test-token", "Content-Type": "application/json" },
  body: JSON.stringify(data),
  method: "POST",
});
const allow = () => vi.mocked(authorizePublicApiRequest).mockResolvedValue({ ok: true, tokenId: "token", user: account });
afterEach(() => { vi.resetAllMocks(); });

test("both endpoints require the existing upload-audio scope", async () => {
  vi.mocked(authorizePublicApiRequest).mockResolvedValue({ ok: false, response: NextResponse.json({}, { status: 403 }) });
  const prep = request("prepare", {});
  const fin = request("finalize", {});
  expect((await prepare(prep)).status).toBe(403);
  expect((await finalize(fin)).status).toBe(403);
  expect(authorizePublicApiRequest).toHaveBeenNthCalledWith(1, { request: prep, requiredScope: "journals:upload-audio" });
  expect(authorizePublicApiRequest).toHaveBeenNthCalledWith(2, { request: fin, requiredScope: "journals:upload-audio" });
  expect(prepareJournalAudio).not.toHaveBeenCalled();
  expect(finalizeJournalAudio).not.toHaveBeenCalled();
});

test("prepare accepts exact decimal bytes and returns a noncacheable URL", async () => {
  allow();
  vi.mocked(prepareJournalAudio).mockResolvedValue({ ok: true, upload: {
    uploadId, uploadUrl: "https://example.com/s3", expiresIn: 600,
    uploadHeaders: { "Content-Type": "audio/mp4", "Content-Length": "8000000", "If-None-Match": "*" },
  } });
  const res = await prepare(request("prepare", { date, sizeBytes: "8000000" }));
  expect(res.status).toBe(201);
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(prepareJournalAudio).toHaveBeenCalledWith({ user: account, date, sizeBytes: 8_000_000 });
});

test("prepare rejects invalid and oversized metadata before signing", async () => {
  allow();
  expect((await prepare(request("prepare", { date: "2026-02-30", sizeBytes: 8000000 }))).status).toBe(400);
  expect((await prepare(request("prepare", { date, sizeBytes: "8 MB" }))).status).toBe(400);
  expect((await prepare(request("prepare", { date, sizeBytes: 128000001 }))).status).toBe(413);
  expect(prepareJournalAudio).not.toHaveBeenCalled();
});

test("finalize returns 404 for a missing session and 200 for a repeated successful save", async () => {
  allow();
  vi.mocked(finalizeJournalAudio).mockResolvedValueOnce({ status: "unknown" })
    .mockResolvedValueOnce({ status: "already-saved", date });
  expect((await finalize(request("finalize", { uploadId }))).status).toBe(404);
  const res = await finalize(request("finalize", { uploadId, date: "2000-01-01" }));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ date, journalUrl: `/journals/${date}`, alreadySaved: true });
  expect(finalizeJournalAudio).toHaveBeenCalledWith({ user: account, uploadId });
});

test("replies with the per-account limit’s Retry-After header", async () => {
  allow();
  vi.mocked(prepareJournalAudio).mockResolvedValue({ ok: false, retryAfter: 120 });
  const res = await prepare(request("prepare", { date, sizeBytes: 8000000 }));
  expect(res.status).toBe(429);
  expect(res.headers.get("Retry-After")).toBe("120");
});
