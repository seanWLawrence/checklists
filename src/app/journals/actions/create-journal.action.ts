"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { EitherAsync } from "purify-ts";

import { getStringFromFormData } from "@/lib/form-data/get-string-from-form-data";
import { logger } from "@/lib/logger";
import {
  CreatedAtLocal,
  Journal,
  JournalAsset,
} from "../journal.types";
import { writeJournal } from "../model/write-journal.model";
import { metadata } from "@/lib/redis/metadata.factory";
import { validateUserLoggedIn } from "@/lib/auth/validate-user-logged-in";
import { getJsonFromFormData } from "@/lib/form-data/get-json-from-form-data";
import { array } from "purify-ts/Codec";
import { upsertJournalEmbedding } from "../lib/upsert-journal-embedding.lib";
import { getJournalCheckInFromFormData } from "../lib/journal-check-in";
import { getJournalAiAnalysis } from "../lib/get-journal-ai-analysis.lib";

export const createJournalAction = async (
  formData: FormData,
): Promise<"conflict" | "error"> => {
  const response = await EitherAsync(async ({ fromPromise, liftEither, throwE }) => {
    const user = await fromPromise(
      validateUserLoggedIn({ variant: "server-action" }),
    );

    const createdAtLocal = await liftEither(
      getStringFromFormData({ name: "createdAtLocal", formData }).chain(
        CreatedAtLocal.decode,
      ),
    );

    const content = await liftEither(
      getStringFromFormData({ name: "content", formData }),
    );
    const transcriptionRaw = await liftEither(
      getStringFromFormData({ name: "transcriptionRaw", formData }),
    );

    const assets = await liftEither(
      getJsonFromFormData({
        name: "assets",
        formData,
        decoder: array(JournalAsset),
      }),
    );

    const checkIn = await liftEither(getJournalCheckInFromFormData({ formData }));
    const analysis = await getJournalAiAnalysis({ content });

    const journal = await liftEither(
      Journal.decode({
        ...metadata(user),
        schemaVersion: 2,
        createdAtLocal,
        entry: {
          content,
          transcriptionRaw,
          assets: assets.length > 0 ? assets : undefined,
        },
        checkIn,
        analysis,
      }),
    );

    if (!(await writeJournal({ journal }))) return throwE("conflict");
    return journal;
  });

  const result = await response.run();
  if (result.isRight()) {
    revalidatePath("/journals");
    await upsertJournalEmbedding({ journal: result.extract() });
    redirect(
      `/journals/${result.extract().createdAtLocal}`,
      RedirectType.push,
    );
  }
  if (result.extract() === "conflict") return "conflict";
  logger.warn("Failed to create journal");
  return "error";
};
