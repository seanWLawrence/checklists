import { createOpenAI } from "@ai-sdk/openai";
import { logger } from "@/lib/logger";
import { workerEnv } from "../../env";
import { EitherAsync } from "purify-ts/EitherAsync";
import { TranscriptionJobOutput } from "../../job.types";
import { getWorkerSecret } from "../../get-worker-secret";
import { GPT_TRANSCRIBE_MODEL, requestGptTranscript } from "./gpt-transcribe";
import { MAX_TRANSCRIPTION_BYTES } from "./prepare-transcription-audio";
const TRANSCRIPTION_PROMPT_VERSION = 1;
const TIMEOUT_IN_MILLI = workerEnv.TIMEOUT_IN_MIN * 60 * 1000;

export type TranscribeAudioPayload = Pick<
  TranscriptionJobOutput,
  "transcriptionRaw"
> & {
  metadata: Pick<
    TranscriptionJobOutput["metadata"],
    "transcriptionModel" | "transcriptionPromptVersion"
  >;
};

const TRANSCRIPT_PROMPT =
  "Please provide a faithful transcription of the audio recording. Keep natural phrasing and detail. Do not summarize or strip conversational context.";

let openAiApiKey: string | undefined;
let openAiClient: ReturnType<typeof createOpenAI> | null = null;

export const transcribeAudio = ({
  audio,
}: {
  audio: File;
}): EitherAsync<unknown, TranscribeAudioPayload> => {
  return EitherAsync(async ({ throwE, fromPromise }) => {
    if (audio.size > MAX_TRANSCRIPTION_BYTES) {
      return throwE(
        new Error("Recording is too large to transcribe (25 MB limit)."),
      );
    }

    logger.debug("Transcribing audio file...");

    const model = workerEnv.OPENAI_TRANSCRIPTION_MODEL;
    const abortSignal = AbortSignal.timeout(TIMEOUT_IN_MILLI);
    let transcript: string;

    if (openAiApiKey === undefined) {
      const secret = await fromPromise(getWorkerSecret());
      openAiApiKey = secret.OPENAI_API_KEY;
    }

    if (model === GPT_TRANSCRIBE_MODEL) {
      transcript = await fromPromise(
        requestGptTranscript({
          audio,
          apiKey: openAiApiKey,
          prompt: TRANSCRIPT_PROMPT,
          abortSignal,
        }),
      );
    } else {
      if (openAiClient === null) {
        openAiClient = createOpenAI({ apiKey: openAiApiKey });
      }

      const response = await openAiClient.transcription(model).doGenerate({
        audio: new Uint8Array(await audio.arrayBuffer()),
        mediaType: audio.type,
        abortSignal,
        providerOptions: {
          openai: { prompt: TRANSCRIPT_PROMPT, temperature: 0 },
        },
      });
      transcript = response.text;
    }

    const transcriptionRaw = transcript.trim();

    if (!transcriptionRaw) {
      return throwE("Transcription result is empty");
    }

    return {
      transcriptionRaw,
      metadata: {
        transcriptionModel: model,
        transcriptionPromptVersion: TRANSCRIPTION_PROMPT_VERSION,
      },
    };
  });
};
