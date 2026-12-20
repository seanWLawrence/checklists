import { Codec, string } from "purify-ts/Codec";
import { EitherAsync } from "purify-ts/EitherAsync";

export const GPT_TRANSCRIBE_MODEL = "gpt-transcribe";
const TranscriptionResponse = Codec.interface({ text: string });

const extensionByMediaType: Record<string, string> = {
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/flac": "flac",
  "audio/mp3": "mp3",
  "audio/mpeg": "mp3",
  "audio/ogg": "ogg",
  "audio/opus": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/webm": "webm",
};

const getUploadFilename = (audio: File) => {
  const mediaType = audio.type.split(";")[0].trim();
  const namedExtension = audio.name.match(/\.(flac|mp3|mp4|mpeg|mpga|m4a|ogg|wav|webm)$/i);
  const extension = extensionByMediaType[mediaType] ?? namedExtension?.[1].toLowerCase();
  return extension ? `recording.${extension}` : "recording";
};

// The pinned AI SDK sends verbose_json with provider options for unknown
// transcription models. GPT-Transcribe accepts json, not verbose_json.
export const requestGptTranscript = ({
  audio,
  apiKey,
  prompt,
  abortSignal,
  fetchImpl = fetch,
}: {
  audio: File;
  apiKey: string;
  prompt: string;
  abortSignal: AbortSignal;
  fetchImpl?: typeof fetch;
}) =>
  EitherAsync(async ({ liftEither, throwE }) => {
    const body = new FormData();
    body.set("file", audio, getUploadFilename(audio));
    body.set("model", GPT_TRANSCRIBE_MODEL);
    body.set("response_format", "json");
    body.set("prompt", prompt);

    const response = await fetchImpl(
      "https://api.openai.com/v1/audio/transcriptions",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: abortSignal,
        body,
      },
    );

    if (!response.ok) {
      // Do not copy provider response bodies (which may contain user data) to job errors.
      return throwE(
        new Error(`OpenAI transcription failed (HTTP ${response.status}).`),
      );
    }

    const json: unknown = await response.json().catch(() => undefined);
    const { text } = await liftEither(
      TranscriptionResponse.decode(json).mapLeft(
        () => new Error("OpenAI returned an invalid transcription response."),
      ),
    );
    return text;
  });
