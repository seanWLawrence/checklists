const LUNA_MODEL = "gpt-6-luna";

const RETIRED_TEXT_MODELS = new Set([
  "gpt-4o-mini",
  "gpt-4o-mini-2024-07-18",
]);

// Keep explicit alternatives available, but migrate the previous app defaults
// even if they are still set in Vercel or the production Actions environment.
export function resolveTextModel(configured: string | undefined): string {
  const model = configured?.trim();
  return !model || RETIRED_TEXT_MODELS.has(model) ? LUNA_MODEL : model;
}

export function resolveFileClassificationModel(configured: string | undefined): string {
  return resolveTextModel(configured?.trim() === "gpt-5-nano" ? undefined : configured);
}

export function resolveTranscriptionModel(configured: string | undefined): string {
  const model = configured?.trim();
  if (
    !model ||
    model === "whisper-1" ||
    /^gpt-4o-(?:(?:mini-)?transcribe(?:-diarize)?)(?:-\d{4}-\d{2}-\d{2})?$/.test(model)
  ) {
    return "gpt-transcribe";
  }
  return model;
}

export function openAITextOptions(model: string, temperature: number) {
  // The pinned provider predates Luna; without forceReasoning it drops
  // reasoningEffort, and temperature is not safe for the default effort.
  return model === LUNA_MODEL || model.startsWith(LUNA_MODEL + "-")
    ? {
        providerOptions: {
          openai: { forceReasoning: true, reasoningEffort: "none" },
        },
      }
    : { temperature };
}
