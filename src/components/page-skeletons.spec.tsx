// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { ApiTokensSkeleton, CollectionSkeleton, EditorSkeleton, JournalEntrySkeleton } from "./page-skeletons";
import JournalLoading from "@/app/journals/loading";
import { TodayJournalCard } from "@/app/journals/components/today-journal-card";
import { buttonVariants } from "./ui/button";

afterEach(cleanup);

test("displays useful route-specific loading status and responsive collection skeletons", () => {
  const { container } = render(<CollectionSkeleton title="Checklists" />);
  expect(screen.getByRole("heading", { name: "Checklists" })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain("Loading checklists");
  expect(container.querySelector('[class*="xl:grid-cols-3"]')).toBeTruthy();
  expect(container.querySelectorAll('[data-slot="card"]')).toHaveLength(3);
});

test("uses the same editor and API token layout widths as the real pages", () => {
  const { rerender, container } = render(<EditorSkeleton title="Edit note" />);
  expect(screen.getByRole("heading", { name: "Edit note" })).toBeTruthy();
  expect(container.querySelector('[class*="md:max-w-3xl"]')).toBeTruthy();
  rerender(<ApiTokensSkeleton />);
  expect(screen.getByRole("heading", { name: "API tokens" })).toBeTruthy();
  expect(container.querySelector('[class*="lg:grid-cols-2"]')).toBeTruthy();
});

test("keeps journal loading and its real card consistent with the emerald accent and default button", () => {
  const { rerender, container } = render(<JournalLoading />);
  expect(screen.getByRole("heading", { name: "Journals" })).toBeTruthy();
  expect(container.querySelector('[class*="--mobile-accent-bg"]')).toBeTruthy();
  rerender(<TodayJournalCard />);
  const link = screen.getByRole("link", { name: "Open today’s journal" });
  expect(link.classList.contains("h-7")).toBe(true);
  expect(link.classList.contains("pointer-coarse:h-9")).toBe(true);
  expect(buttonVariants().includes("h-7")).toBe(true);
});


test("entry loading preserves the journal workspace and hides its timeline on phones", () => {
  const {container} = render(<JournalEntrySkeleton title="Edit journal" />);
  expect(screen.getByRole("heading", {name: "Edit journal"})).toBeTruthy();
  expect(container.querySelector("aside")?.classList.contains("hidden")).toBe(true);
  expect(container.querySelector("aside")?.classList.contains("lg:block")).toBe(true);
});

test("uses identical timeline placeholder markup in home and entry loading", () => {
  const { rerender, container } = render(<JournalLoading />);
  const placeholder = container.querySelector('[data-slot="journal-timeline-skeleton"]')?.outerHTML;
  const homeSidebar = container.querySelector("aside")?.className;
  expect(placeholder).toBeTruthy();
  rerender(<JournalEntrySkeleton title="Edit journal" />);
  expect(container.querySelector('[data-slot="journal-timeline-skeleton"]')?.outerHTML).toBe(placeholder);
  expect(container.querySelector("aside")?.className).toBe(homeSidebar + " hidden lg:block");
  expect(container.querySelector("[data-slot=card]")).toBeNull();
});
