import { execFile as execFileCallback } from "node:child_process";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { EitherAsync } from "purify-ts/EitherAsync";
import { Either } from "purify-ts/Either";

const execFile = promisify(execFileCallback);
export const MAX_TRANSCRIPTION_BYTES = 25_000_000;

const CONVERSION_TIMEOUT_MS = 8 * 60 * 1000;

export const getAudioExtractionArgs = ({
  inputPath,
  outputPath,
}: {
  inputPath: string;
  outputPath: string;
}) => [
  "-y",
  "-i",
  inputPath,
  "-vn",
  "-map",
  "0:a:0",
  "-ac",
  "1",
  "-c:a",
  "aac",
  "-b:a",
  "32k",
  outputPath,
];

export const prepareTranscriptionAudio = ({
  media,
  ffmpegPath = process.env.FFMPEG_PATH ?? "/opt/ffmpeg",
}: {
  media: File;
  ffmpegPath?: string;
}): EitherAsync<unknown, File> => {
  if (media.type !== "video/mp4" && media.size <= MAX_TRANSCRIPTION_BYTES) {
    return EitherAsync.liftEither(Either.of(media));
  }

  return EitherAsync(async ({ throwE }) => {
    let workingDirectory: string | undefined;

    try {
      workingDirectory = await mkdtemp(path.join(tmpdir(), "transcription-"));
      const inputPath = path.join(workingDirectory, "input.mp4");
      const outputPath = path.join(workingDirectory, "audio.m4a");

      await writeFile(inputPath, new Uint8Array(await media.arrayBuffer()));
      await execFile(
        ffmpegPath,
        getAudioExtractionArgs({ inputPath, outputPath }),
        { timeout: CONVERSION_TIMEOUT_MS },
      );

      if ((await stat(outputPath)).size > MAX_TRANSCRIPTION_BYTES) {
        return throwE(
          new Error("Recording is too large to transcribe even after compression (25 MB limit)."),
        );
      }

      const audio = await readFile(outputPath);
      return new File([audio], "audio.m4a", { type: "audio/mp4" });
    } catch (error) {
      return throwE(error);
    } finally {
      if (workingDirectory) {
        await rm(workingDirectory, { force: true, recursive: true });
      }
    }
  });
};
