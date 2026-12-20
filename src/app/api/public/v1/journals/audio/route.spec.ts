import { Buffer } from "node:buffer";
import { beforeEach, expect, test, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { authorizePublicApiRequest } from "../../lib/authorize-public-api-request";
import { appendJournalVoiceMemo, MAX_VOICE_MEMO_BYTES } from "@/app/journals/model/append-journal-voice-memo.model";
import { POST } from "./route";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("../../lib/authorize-public-api-request", () => ({ authorizePublicApiRequest: vi.fn() }));
vi.mock("@/app/journals/model/append-journal-voice-memo.model", () => ({
  appendJournalVoiceMemo: vi.fn(),
  MAX_VOICE_MEMO_BYTES: 4_000_000,
}));

const m4a = () => Buffer.from("00000018667479704d344120000000004d34412069736f6d", "hex");

function request(date: string, bytes = new Uint8Array(m4a())) {
  const form = new FormData();
  form.set("date", date);
  form.set("audio", new Blob([bytes], { type: "audio/x-m4a" }), "Recording.m4a");
  return new NextRequest("http://localhost/api/public/v1/journals/audio", {
    method: "POST",
    headers: { Authorization: "Bearer test-token" },
    body: form,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(authorizePublicApiRequest).mockResolvedValue({
    ok: true, user: { username: "test" }, tokenId: "test-id",
  });
});

test.each([401, 403, 429])("passes auth refusal %i through without persisting an upload", async (status) => {
  vi.mocked(authorizePublicApiRequest).mockResolvedValue({
    ok: false, response: NextResponse.json({}, { status }),
  });
  const res = await POST(request("2026-12-20"));
  expect(res.status).toBe(status);
  expect(appendJournalVoiceMemo).not.toHaveBeenCalled();
});

test("accepts multipart M4A for the local date and requires journal audio scope", async () => {
  vi.mocked(appendJournalVoiceMemo).mockResolvedValue("saved");
  const req = request("2026-12-20");
  const res = await POST(req);
  expect(res.status).toBe(201);
  expect(await res.json()).toEqual({
    date: "2026-12-20", journalUrl: "/journals/2026-12-20", alreadySaved: false,
  });
  expect(authorizePublicApiRequest).toHaveBeenCalledWith({ request: req, requiredScope: "journals:upload-audio" });
  expect(appendJournalVoiceMemo).toHaveBeenCalledWith({ user: { username: "test" }, date: "2026-12-20", body: m4a() });
});

test("returns 200 when a lost-response retry was already saved", async () => {
  vi.mocked(appendJournalVoiceMemo).mockResolvedValue("already-saved");
  const res = await POST(request("2026-12-20"));
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ alreadySaved: true });
});

test("rejects oversized, mislabeled or incorrectly dated audio before writing", async () => {
  expect((await POST(request("2026-02-30"))).status).toBe(400);
  expect((await POST(request("2026-12-20", new Uint8Array(MAX_VOICE_MEMO_BYTES + 1)))).status).toBe(413);
  expect((await POST(request("2026-12-20", new Uint8Array(24)))).status).toBe(415);
  expect(appendJournalVoiceMemo).not.toHaveBeenCalled();
});

function fileRequest(query = "?date=2026-12-20", bytes = new Uint8Array(m4a()), contentType?: string) {
  return new NextRequest(`http://localhost/api/public/v1/journals/audio${query}`, {
    method: "POST",
    headers: {
      Authorization: "Bearer test-token",
      ...(contentType ? { "Content-Type": contentType } : {}),
    },
    body: bytes,
  });
}

test.each(["audio/mp4", "application/octet-stream", undefined])("accepts a Shortcuts File body with type %s", async (type) => {
  vi.mocked(appendJournalVoiceMemo).mockResolvedValue("saved");
  const req = fileRequest(undefined, undefined, type);
  expect((await POST(req)).status).toBe(201);
  expect(appendJournalVoiceMemo).toHaveBeenCalledWith({ user: { username: "test" }, date: "2026-12-20", body: m4a() });
});

test("rejects missing or ambiguous File body dates, oversized bodies without a length header, and non-M4A", async () => {
  expect((await POST(fileRequest(""))).status).toBe(400);
  expect((await POST(fileRequest("?date=2026-12-20&date=2026-12-21"))).status).toBe(400);
  expect((await POST(fileRequest(undefined, new Uint8Array(MAX_VOICE_MEMO_BYTES + 1)))).status).toBe(413);
  expect((await POST(fileRequest(undefined, new Uint8Array(24)))).status).toBe(415);
  expect((await POST(fileRequest(undefined, undefined, "application/x-www-form-urlencoded"))).status).toBe(415);
  expect(appendJournalVoiceMemo).not.toHaveBeenCalled();
});
