"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { EitherAsync } from "purify-ts/EitherAsync";

import { getJsonFromFormData } from "@/lib/form-data/get-json-from-form-data";
import { getStringFromFormData } from "@/lib/form-data/get-string-from-form-data";
import { logger } from "@/lib/logger";
import { Journal, CreatedAtLocal, JournalAsset } from "../journal.types";
import { validateUserLoggedIn } from "@/lib/auth/validate-user-logged-in";
import { writeJournal } from "../model/write-journal.model";
import { metadataToDatabaseDto } from "@/lib/codec/metadata-to-database-dto";
import { array } from "purify-ts/Codec";
import { Metadata } from "@/lib/types";
import { upsertJournalEmbedding } from "../lib/upsert-journal-embedding.lib";
import { getJournalCheckInFromFormData } from "../lib/journal-check-in";
import { getJournalAiAnalysis } from "../lib/get-journal-ai-analysis.lib";

export const updateJournalAction = async (
  formData: FormData,
): Promise<"conflict" | "error"> => {
  const response = await EitherAsync(async ({ fromPromise, liftEither, throwE }) => {
    const user = await fromPromise(
      validateUserLoggedIn({ variant: "server-action" }),
    );

    const metadata = await liftEither(
      getJsonFromFormData({ name: "metadata", formData, decoder: Metadata }),
    );

    if (metadata.user.username !== user.username) return throwE("error");

    const existingCreatedAtLocal = await liftEither(
      getStringFromFormData({ name: "existingCreatedAtLocal", formData }).chain(
        CreatedAtLocal.decode,
      ),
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
        formData,
        name: "assets",
        decoder: array(JournalAsset),
      }),
    );

    const checkIn = await liftEither(getJournalCheckInFromFormData({ formData }));
    const analysis = await getJournalAiAnalysis({ content });

    const journal = await liftEither(
      Journal.decode({
        ...metadataToDatabaseDto({
          ...metadata,
          updatedAtIso: new Date(Math.max(Date.now(), metadata.updatedAtIso.getTime() + 1)),
        }),
        user,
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

    const saved = await writeJournal({ journal, prior: metadata, originalDate: existingCreatedAtLocal });
    if (!saved) return throwE("conflict");
    revalidatePath("/journals");
    revalidatePath(`/journals/${existingCreatedAtLocal}`);
    revalidatePath(`/journals/${existingCreatedAtLocal}/edit`);
    revalidatePath(`/journals/${createdAtLocal}`);
    revalidatePath(`/journals/${createdAtLocal}/edit`);
    return journal;
  }).run();

  if (response.isRight()) {
    await upsertJournalEmbedding({ journal: response.extract() });
    redirect(`/journals/${response.extract().createdAtLocal}`, RedirectType.push);
  }
  if (response.extract() === "conflict") return "conflict";
  logger.warn("Failed to update journal");
  return "error";
};
