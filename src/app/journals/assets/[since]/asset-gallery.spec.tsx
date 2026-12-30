// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { AssetSection, OrphanedAssetsSection, type AssetGalleryItem } from "./asset-gallery";
import { filterAssetRange } from "./asset-range-filter";

vi.mock("@/components/image", () => ({ Image: ({ alt }: { alt: string }) => <span>{alt} photo preview</span> }));
vi.mock("../../actions/attach-orphaned-asset.action", () => ({ attachOrphanedAssetAction: vi.fn() }));
vi.mock("@/components/browser-local-asset-time", () => ({
  BrowserLocalAssetTime: ({ inputName }: { inputName: string }) => <input type="date" name={inputName} defaultValue="2026-12-30" />,
}));
afterEach(cleanup);

const asset: AssetGalleryItem = {
  filename: "recording-01.m4a",
  caption: "Voice memo",
  variant: "audio",
  previewUrl: "https://example.test/signed-audio",
  createdAtLocal: "2026-12-30",
  updatedAtIso: new Date("2026-12-30T12:00:00Z"),
  fileSizeBytes: 1_250_000,
};

test("asset cards retain playback, journal navigation and exact download link", () => {
  const { container } = render(<AssetSection title="Audio" items={[asset]} />);
  expect(screen.getByText("Voice memo")).toBeTruthy();
  expect(screen.getByText(asset.filename)).toBeTruthy();
  expect(screen.getByText(/1.3 MB/)).toBeTruthy();
  expect(container.querySelector("audio source")?.getAttribute("src")).toBe(asset.previewUrl);
  expect(screen.getByRole("link", { name: "View journal" }).getAttribute("href")).toBe("/journals/2026-12-30");
  const download = screen.getByRole("link", { name: "Download" });
  expect(download.getAttribute("href")).toBe(asset.previewUrl);
  expect(download.getAttribute("download")).toBe(asset.filename);
});

test("empty sections and orphan recovery stay available", () => {
  const { container } = render(<>
    <AssetSection title="Photos" items={[]} />
    <OrphanedAssetsSection items={[{ ...asset, lastModifiedIso: asset.updatedAtIso.toISOString() }]} since="2026-12-01to2026-12-31" />
  </>);
  expect(screen.getByText("No photos in this range.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Attach to journal" })).toBeTruthy();
  const form = new FormData(container.querySelector("form")!);
  expect(form.get("filename")).toBe(asset.filename);
  expect(form.get("variant")).toBe("audio");
  expect(form.get("since")).toBe("2026-12-01to2026-12-31");
  expect(form.get("createdAtLocal")).toBe("2026-12-30");
});

test("new date controls map to existing inclusive, calendar-validated URLs", () => {
  const original = "2026-01-01to2026-12-31";
  const fields = new FormData();
  fields.set("from", "2026-12-01");
  fields.set("to", "2026-12-30");
  expect(filterAssetRange(fields, original)).toBe("2026-12-01to2026-12-30");
  fields.set("to", "2026-11-01");
  expect(filterAssetRange(fields, original)).toBe(original);
  fields.set("to", "2027-02-30");
  expect(filterAssetRange(fields, original)).toBe(original);
});
