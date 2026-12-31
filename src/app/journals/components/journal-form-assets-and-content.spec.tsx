// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { JournalFormAssetsAndContent } from "./journal-form-assets-and-content";

vi.mock("./journal-asset-manager", () => ({ JournalAssetManager: () => null }));

afterEach(cleanup);

it("keeps the compact writing panel collapsible without losing journal text or raw transcript", () => {
  const { container } = render(
    <form>
      <JournalFormAssetsAndContent initialContent="Existing note" initialTranscriptionRaw="Raw transcript" initialAssets={[]} />
    </form>,
  );
  const textarea = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your thoughts" });
  expect(textarea.rows).toBe(8);
  expect(textarea.classList.contains("placeholder:text-xs")).toBe(true);
  expect(screen.queryByText("Your thoughts")).toBeNull();
  fireEvent.change(textarea, { target: { value: "Updated note" } });
  const collapse = screen.getByRole("button", { name: "Collapse journal" });
  expect(collapse.closest("h2")).not.toBeNull();
  expect(collapse.classList.contains("aria-expanded:bg-transparent")).toBe(true);
  expect(collapse.classList.contains("px-0")).toBe(true);
  const panelId = collapse.getAttribute("aria-controls");
  fireEvent.click(collapse);
  expect(document.getElementById(panelId!)?.hidden).toBe(true);
  const formData = new FormData(container.querySelector("form")!);
  expect(formData.get("content")).toBe("Updated note");
  expect(formData.get("transcriptionRaw")).toBe("Raw transcript");
  const expand = screen.getByRole("button", { name: "Expand journal" });
  expect(expand.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(expand);
  expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your thoughts" }).value).toBe("Updated note");
  expect(screen.queryByText(/Write freely or use Markdown headings/)).toBeNull();
});
