// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DesktopNavigation } from "./desktop-navigation";

const navigation = vi.hoisted(() => ({ pathname: "/journals/2026-12-20/edit" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));
afterEach(cleanup);

it("offers each primary desktop destination with an active section on detail pages", () => {
  render(<DesktopNavigation />);
  expect(screen.getAllByRole("link")).toHaveLength(6);
  expect(screen.getByRole("link", { name: "Journal" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("link", { name: "Checklists" }).getAttribute("aria-current")).toBeNull();
  expect(screen.getByRole("link", { name: "Goals" }).getAttribute("href")).toBe("/goals");
  expect(screen.getByRole("link", { name: "Files" }).getAttribute("href")).toBe("/files");
});
