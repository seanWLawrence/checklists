import { EitherAsync } from "purify-ts/EitherAsync";
import {
  AssetsPresignPutObjectBody,
  AssetsPresignPutObjectResponse,
} from "@/app/api/assets/presign/put/types";
import { AssetVariant } from "@/components/assets/asset.types";
import { uploadFileToPresignedUrl } from "./upload-file-to-presigned-url";

export const getAssetVariant = (file: File): AssetVariant | null => {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("video/")) return "video";
  return null;
};

export const uploadAsset = (
  file: File,
  options?: { expectedUsername?: string; signal?: AbortSignal },
): EitherAsync<unknown, { filename: string; assetVariant: AssetVariant }> => {
  return EitherAsync(async ({ liftEither, throwE, fromPromise }) => {
    const assetVariant = getAssetVariant(file);

    if (!assetVariant) {
      return throwE(`Unsupported file type: ${file.type}`);
    }

    const body = await liftEither(
      AssetsPresignPutObjectBody.decode({
        filename: file.name,
        contentType: file.type,
        variant: assetVariant,
      }).map((decoded) => JSON.stringify(decoded)),
    );

    const presignResponse = await fetch("/api/assets/presign/put", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(options?.expectedUsername ? { "x-checklists-expected-account": encodeURIComponent(options.expectedUsername) } : {}),
      },
      body,
      signal: options?.signal,
    });

    if (!presignResponse.ok) {
      const errorBody = await presignResponse.text();
      return throwE(
        `Failed to get upload URL (${presignResponse.status}): ${errorBody || presignResponse.statusText}`,
      );
    }

    const { uploadUrl, filename } = await liftEither(
      AssetsPresignPutObjectResponse.decode(await presignResponse.json()),
    );

    await fromPromise(uploadFileToPresignedUrl({ file, uploadUrl, signal: options?.signal }));

    return { filename, assetVariant };
  });
};
