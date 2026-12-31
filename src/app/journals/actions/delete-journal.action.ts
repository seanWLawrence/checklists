"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { EitherAsync } from "purify-ts";
import { getStringFromFormData } from "@/lib/form-data/get-string-from-form-data";
import { getJsonFromFormData } from "@/lib/form-data/get-json-from-form-data";
import { Metadata } from "@/lib/types";
import { logger } from "@/lib/logger";
import { CreatedAtLocal } from "../journal.types";
import { getJournal } from "../model/get-journal.model";
import { deleteCurrentJournal } from "../model/write-journal.model";
import { deleteObject } from "@/lib/aws/s3/delete-object";

export const deleteJournalAction = async (
  formData: FormData,
): Promise<"conflict" | "error"> => {
  const result = await EitherAsync(async ({ liftEither, fromPromise, throwE }) => {
    const createdAtLocal = await liftEither(
      getStringFromFormData({ name: "createdAtLocal", formData }).chain(CreatedAtLocal.decode),
    );
    const prior = await liftEither(getJsonFromFormData({ name: "metadata", formData, decoder: Metadata }));
    const journal = await fromPromise(getJournal(createdAtLocal));
    if (prior.user.username !== journal.user.username ||
        prior.id !== journal.id || prior.updatedAtIso.getTime() !== journal.updatedAtIso.getTime() ||
        !(await deleteCurrentJournal({ journal }))) {
      return throwE("conflict");
    }

    const assetResults = await Promise.all(
      (journal.entry.assets ?? []).map(({ filename }) => deleteObject({ filename }).run()),
    );
    if (assetResults.some((item) => item.isLeft())) logger.warn("A deleted journal asset could not be cleaned up");
    revalidatePath("/journals");
    revalidatePath("/goals");
    revalidatePath(`/journals/${createdAtLocal}`);
    revalidatePath(`/journals/${createdAtLocal}/edit`);
    return true;
  }).run();

  if (result.isRight()) redirect("/journals/entries", RedirectType.push);
  if (result.extract() === "conflict") return "conflict";
  logger.warn("Could not delete journal");
  return "error";
};
