// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { journalExistsAction } from "../actions/journal-exists.action";
import { TodayJournalGate } from "./today-journal-gate";

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("../actions/journal-exists.action", () => ({ journalExistsAction: vi.fn() }));

const router = { replace: vi.fn() };
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe("today’s journal shortcut", () => {
  it("opens the existing entry without exposing an empty duplicate form", async () => {
    vi.mocked(journalExistsAction).mockResolvedValue(true);
    render(<TodayJournalGate><div>New journal form</div></TodayJournalGate>);
    expect(screen.queryByText("New journal form")).toBeNull();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(expect.stringMatching(/^\/journals\/\d{4}-\d{2}-\d{2}\/edit$/)));
    expect(screen.queryByText("New journal form")).toBeNull();
  });

  it("preserves the requested capture mode when today already has an entry", async () => {
    vi.mocked(journalExistsAction).mockResolvedValue(true);
    render(<TodayJournalGate focus="write"><div>New journal form</div></TodayJournalGate>);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(expect.stringMatching(/\/edit\?focus=write$/)));
  });

  it("opens the new form when no entry exists", async () => {
    vi.mocked(journalExistsAction).mockResolvedValue(false);
    render(<TodayJournalGate><div>New journal form</div></TodayJournalGate>);
    expect(await screen.findByText("New journal form")).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("can retry a failed lookup", async () => {
    vi.mocked(journalExistsAction).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(false);
    render(<TodayJournalGate><div>New journal form</div></TodayJournalGate>);
    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByText("New journal form")).toBeTruthy();
  });
});
