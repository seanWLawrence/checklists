import { expect, test, vi } from "vitest";
import Journals from "./page";

const { redirect } = vi.hoisted(() => ({ redirect: vi.fn((url: string) => { throw new Error(url); }) }));
vi.mock("next/navigation", () => ({ redirect }));

test("visiting Journal directly opens the existing local-date today gate", async () => {
  await expect(Journals({ searchParams: Promise.resolve({}) })).rejects.toThrow("/journals/new?today=1");
  expect(redirect).toHaveBeenLastCalledWith("/journals/new?today=1");
});

test("old year, page, and search links redirect to explicit entries history", async () => {
  await expect(Journals({ searchParams: Promise.resolve({ sinceYear: "2025", q: "grateful", page: "2" }) })).rejects.toThrow("/journals/entries?sinceYear=2025&q=grateful&page=2");
  await expect(Journals({ searchParams: Promise.resolve({ view: "entries" }) })).rejects.toThrow("/journals/entries");
});
