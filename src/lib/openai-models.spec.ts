import { createOpenAI } from "@ai-sdk/openai";
import { generateText, Output } from "ai";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import {
  openAITextOptions,
  resolveFileClassificationModel,
  resolveTextModel,
  resolveTranscriptionModel,
} from "./openai-models";

describe("Checklists model migration", () => {
  test("upgrades the prior production configuration and keeps other explicit overrides", () => {
    expect(resolveTextModel("gpt-4o-mini")).toBe("gpt-6-luna");
    expect(resolveTextModel(" gpt-4o-mini-2024-07-18 ")).toBe("gpt-6-luna");
    expect(resolveTextModel(undefined)).toBe("gpt-6-luna");
    expect(resolveTextModel("gpt-6.1-terra")).toBe("gpt-6.1-terra");
    expect(resolveFileClassificationModel("gpt-5-nano")).toBe("gpt-6-luna");
    expect(resolveTranscriptionModel("whisper-1")).toBe("gpt-transcribe");
    expect(resolveTranscriptionModel("gpt-4o-mini-transcribe-2025-12-15")).toBe("gpt-transcribe");
    expect(resolveTranscriptionModel("gpt-4o-transcribe-diarize")).toBe("gpt-transcribe");
    expect(resolveTranscriptionModel(undefined)).toBe("gpt-transcribe");
    expect(resolveTranscriptionModel("another-model")).toBe("another-model");
  });

  test("the installed SDK sends Luna's reasoning option and parses structured output", async () => {
    let requestBody: unknown;
    let requestUrl = "";
    const client = createOpenAI({
      apiKey: "test-key",
      fetch: async (url, init) => {
        requestUrl = String(url);
        requestBody = JSON.parse(String(init?.body));
        return Response.json({
          id: "res_test",
          created_at: 1,
          model: "gpt-6-luna",
          status: "completed",
          output: [{
            id: "msg_test",
            type: "message",
            role: "assistant",
            content: [{
              type: "output_text",
              text: '{"sections":[{"heading":"Goals","bullets":["Maybe run a 5K."]}]}',
              annotations: [],
            }],
          }],
          usage: { input_tokens: 30, output_tokens: 16 },
        });
      },
    });

    const model = resolveTextModel("gpt-4o-mini");
    const result = await generateText({
      model: client(model),
      ...openAITextOptions(model, 0.35),
      prompt: "I think maybe I'll run a 5K.",
      output: Output.object({
        schema: z.object({
          sections: z.array(z.object({ heading: z.string(), bullets: z.array(z.string()) })),
        }),
      }),
    });

    expect(requestUrl).toMatch(/\/v1\/responses$/);
    expect(requestBody).toMatchObject({
      model: "gpt-6-luna",
      reasoning: { effort: "none" },
      text: { format: { type: "json_schema", strict: true } },
    });
    expect(requestBody).not.toHaveProperty("temperature");
    expect(result.output.sections).toEqual([{ heading: "Goals", bullets: ["Maybe run a 5K."] }]);
  });
});
