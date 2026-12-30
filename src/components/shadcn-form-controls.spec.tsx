// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { Input } from "./input";
import { Fieldset } from "./fieldset";
import { Label } from "./label";
import { MenuButton } from "./menu-button";
import { SubmitButton } from "./submit-button";
import { Textarea } from "./textarea";
import { Slider } from "./ui/slider";
import { Switch } from "./ui/switch";
import { useState } from "react";

// jsdom has no Web Animations API. The primitives still own state and events.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "getAnimations", {
    configurable: true,
    value: () => [],
  });
});
afterEach(cleanup);
afterAll(() => Reflect.deleteProperty(HTMLElement.prototype, "getAnimations"));

describe("shadcn UI SDK controls", () => {
  it("preserves native form fields, hidden completed checklist items and autosave notifications", () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    render(
      <form onSubmit={(event) => {
        event.preventDefault();
        onSubmit(Object.fromEntries(new window.FormData(event.currentTarget)));
      }}>
        <Label label="Name"><Input name="name" required defaultValue="Packing" /></Label>
        <Label label="Notes"><Textarea name="notes" defaultValue="Sample details" /></Label>
        <Checkbox name="item__visible" onCheckedChange={onChange}>Pack helmet</Checkbox>
        <div hidden><Checkbox name="item__hidden" defaultChecked>Completed task</Checkbox></div>
        <Button>Do not submit</Button>
        <SubmitButton>Save</SubmitButton>
      </form>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Do not submit" }));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Pack helmet" }));
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenLastCalledWith({
      name: "Packing", notes: "Sample details", item__visible: "on", item__hidden: "on",
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Pack helmet" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenLastCalledWith({
      name: "Packing", notes: "Sample details", item__hidden: "on",
    });
  });

  it("keeps a native, named fieldset inside the section card", () => {
    render(
      <Fieldset legend="Ratings" className="test-card">
        <Label label="Mood"><input type="range" name="ratingMood" min={1} max={5} /></Label>
      </Fieldset>,
    );
    const ratings = screen.getByRole("group", { name: "Ratings" });
    expect(ratings.tagName).toBe("FIELDSET");
    expect(ratings.firstElementChild?.tagName).toBe("LEGEND");
    expect(ratings.parentElement?.classList.contains("test-card")).toBe(true);
    expect(ratings.contains(screen.getByRole("slider", { name: "Mood" }))).toBe(true);
  });

  it("renders a keyboard-adjustable named slider with one submit value", () => {
    const onSubmit = vi.fn();
    render(
      <form onSubmit={(event) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget).getAll("ratingMood"));
      }}>
        <Slider label="Mood" name="ratingMood" defaultValue={3} required />
        <SubmitButton size="lg">Save rating</SubmitButton>
      </form>,
    );
    const slider = screen.getByRole<HTMLInputElement>("slider", { name: "Mood" });
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    fireEvent.keyUp(slider, { key: "ArrowRight" });
    expect(slider.value).toBe("4");
    expect(slider.parentElement?.classList.contains("start-[25%]")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Save rating" }));
    expect(onSubmit).toHaveBeenLastCalledWith(["4"]);
  });

  it("keeps journal detail sliders read-only and exposes their rating", () => {
    render(<Slider label="Energy" value={2} readOnly />);
    const slider = screen.getByRole<HTMLInputElement>("slider", { name: "Energy" });
    expect(slider.getAttribute("aria-readonly")).toBe("true");
    fireEvent.keyDown(slider, { key: "End" });
    fireEvent.input(slider, { target: { value: "5" } });
    expect(slider.value).toBe("2");
  });

  it("exposes the media opt-in as a labeled switch without submitting a form", () => {
    const onSubmit = vi.fn();
    function Preview() {
      const [enabled, setEnabled] = useState(false);
      return (
        <form onSubmit={onSubmit}>
          <label>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
            Try faster audio saves on this device
          </label>
          {enabled && <Button>Import audio to transcribe</Button>}
        </form>
      );
    }
    render(<Preview />);
    expect(screen.queryByRole("button", { name: "Import audio to transcribe" })).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "Try faster audio saves on this device" }));
    expect(screen.getByRole("button", { name: "Import audio to transcribe" })).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("opens an accessible popover and preserves the action callback", async () => {
    const action = vi.fn();
    render(<MenuButton aria-label="Checklist actions" menu={<Button onClick={action}>Show completed</Button>} />);
    const trigger = screen.getByRole("button", { name: "Checklist actions" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    // jsdom does not emulate the browser's native popover top layer.
    const menuAction = await screen.findByText("Show completed");
    expect(menuAction.closest('[role="dialog"]')?.getAttribute("aria-labelledby")).toBeTruthy();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(menuAction);
    expect(action).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(screen.queryByText("Show completed")).toBeNull();
    });
  });
});
