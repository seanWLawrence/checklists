import "@nobush/server-only";

import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";

import { JournalAnalysis, SentimentLabel } from "../journal.types";
import {
  MIN_JOURNAL_ANALYSIS_CHARS,
  OPENAI_JOURNAL_ANALYSIS_MODEL,
} from "@/lib/env.server";
import { openAITextOptions } from "@/lib/openai-models";
import { logger } from "@/lib/logger";
import { getJournalAnalysisInput } from "./get-journal-embedding-input.lib";

const ANALYSIS_VERSION = 2;

const emptyAnalysis = ({ now }: { now: string }): JournalAnalysis => ({
  dailySummary: undefined,
  sentiment: undefined,
  updatedAt: now,
  version: ANALYSIS_VERSION,
});

const extractJson = (text: string): string => {
  const trimmed = text.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  throw new Error("Could not extract JSON object from model response");
};

export const getJournalAiAnalysis = async ({
  content,
}: {
  content: string;
}): Promise<JournalAnalysis> => {
  const now = new Date().toISOString();
  const normalizedContent = getJournalAnalysisInput({ content });

  if (
    !normalizedContent ||
    normalizedContent.length < MIN_JOURNAL_ANALYSIS_CHARS
  ) {
    return emptyAnalysis({ now });
  }

  try {
    const response = await generateText({
      model: openai(OPENAI_JOURNAL_ANALYSIS_MODEL),
      ...openAITextOptions(OPENAI_JOURNAL_ANALYSIS_MODEL, 0.2),
      system:
        "You analyze personal journal entries. Return only strict JSON with no markdown and no extra keys.",
      prompt:
        "Analyze this journal entry and return this exact JSON shape: " +
        '{ "dailySummary": string, "sentiment": { "valence": number between -1 and 1, "label": "negative"|"mixed"|"neutral"|"positive", "confidence": number between 0 and 1 } }. ' +
        "Rules: dailySummary must be 1-3 concise sentences. Sentiment must be grounded in the text.\n\nJournal entry:\n" +
        normalizedContent,
    });

    const parsed = JSON.parse(extractJson(response.text));

    const decoded = JournalAnalysis.decode({
      dailySummary: parsed?.dailySummary,
      sentiment:
        typeof parsed?.sentiment === "object" && parsed?.sentiment
          ? {
              valence: Number(parsed.sentiment.valence),
              label: parsed.sentiment.label as SentimentLabel,
              confidence:
                parsed.sentiment.confidence == null
                  ? undefined
                  : Number(parsed.sentiment.confidence),
            }
          : undefined,
      updatedAt: now,
      version: ANALYSIS_VERSION,
    });

    if (decoded.isRight()) {
      return decoded.extract();
    }

    logger.warn(
      "Journal AI analysis failed codec validation",
      decoded.extract(),
    );
    return emptyAnalysis({ now });
  } catch (error) {
    logger.warn("Failed to generate journal AI analysis", error);
    return emptyAnalysis({ now });
  }
};
