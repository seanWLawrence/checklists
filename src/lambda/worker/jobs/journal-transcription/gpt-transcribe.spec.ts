import { test } from "vitest";
import { requestGptTranscript } from "./gpt-transcribe";

const audio = new File(["memo bytes"], "private-key.m4a", { type: "audio/mp4" });
const apiKey = "test-key";
const abortSignal = AbortSignal.timeout(10_000);

test("sends documented JSON multipart requests for completed iPhone recordings", async ({ expect }) => {
  const result = await requestGptTranscript({
    audio,
    apiKey,
    prompt: "Keep the original wording.",
    abortSignal,
    fetchImpl: async (url, init) => {
      expect(url).toBe("https://api.openai.com/v1/audio/transcriptions");
      expect(init?.method).toBe("POST");
      expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-key");
      expect(init?.signal).toBe(abortSignal);
      const form = await new Request(url, init).formData();
      expect([...form.keys()].sort()).toEqual(["file", "model", "prompt", "response_format"]);
      expect(form.get("model")).toBe("gpt-transcribe");
      expect(form.get("response_format")).toBe("json");
      expect(form.get("prompt")).toBe("Keep the original wording.");
      const file = form.get("file");
      expect(file).toBeInstanceOf(File);
      if (!(file instanceof File)) throw new Error("missing audio");
      expect(file.name).toBe("recording.m4a");
      expect(file.type).toBe("audio/mp4");
      expect(await file.text()).toBe("memo bytes");

      return Response.json({
        text: "This is the transcript.",
        languages: [{ code: "en" }],
        usage: { type: "duration", seconds: 2 },
      });
    },
  }).run();
  expect(result.unsafeCoerce()).toBe("This is the transcript.");
});

test("rejects invalid transcript responses", async ({ expect }) => {
  const result = await requestGptTranscript({
    audio,
    apiKey,
    prompt: "",
    abortSignal,
    fetchImpl: async () => Response.json({ text: 123 }),
  }).run();
  expect(result.extract()).toEqual(new Error("OpenAI returned an invalid transcription response."));
});

test("retains a retryable provider status without leaking response contents", async ({ expect }) => {
  const result = await requestGptTranscript({
    audio,
    apiKey,
    prompt: "",
    abortSignal,
    fetchImpl: async () =>
      Response.json({ error: { message: "sensitive details" } }, { status: 429 }),
  }).run();
  expect(result.extract()).toEqual(new Error("OpenAI transcription failed (HTTP 429)."));
});
