import { test } from "vitest";

import { getAudioExtractionArgs, prepareTranscriptionAudio } from "./prepare-transcription-audio";

test("extracts compact mono AAC audio without video", ({ expect }) => {
  expect(
    getAudioExtractionArgs({
      inputPath: "/tmp/input.mp4",
      outputPath: "/tmp/audio.m4a",
    }),
  ).toEqual([
    "-y",
    "-i",
    "/tmp/input.mp4",
    "-vn",
    "-map",
    "0:a:0",
    "-ac",
    "1",
    "-c:a",
    "aac",
    "-b:a",
    "32k",
    "/tmp/audio.m4a",
  ]);
});

test("preserves small iPhone recordings without invoking FFmpeg", async ({ expect }) => {
  const memo = new File(["memo bytes"], "journal.m4a", { type: "audio/mp4" });
  const result = await prepareTranscriptionAudio({
    media: memo,
    ffmpegPath: "/not-installed",
  }).run();
  expect(result.unsafeCoerce()).toBe(memo);
});
