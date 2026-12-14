// Keyboard focus in the pop-ups (DraftEntry, ReplayPicker): the pure rules, without a DOM.
import { describe, expect, it } from "vitest";
import { wrapFocus } from "./popupFocus";

describe("wrapFocus", () => {
  it("sends Tab from the last control to the first", () => {
    expect(wrapFocus(5, 4, false)).toBe(0);
  });

  it("sends Shift+Tab from the first control to the last", () => {
    expect(wrapFocus(5, 0, true)).toBe(4);
  });

  it("lets the browser move focus between the other controls", () => {
    expect(wrapFocus(5, 2, false)).toBeNull();
    expect(wrapFocus(5, 2, true)).toBeNull();
    expect(wrapFocus(5, 0, false)).toBeNull();
    expect(wrapFocus(5, 4, true)).toBeNull();
  });

  it("brings focus that is on none of the controls (the pop-up itself) to the first, or with Shift the last", () => {
    expect(wrapFocus(5, -1, false)).toBe(0);
    expect(wrapFocus(5, -1, true)).toBe(4);
  });

  it("keeps focus on a single control", () => {
    expect(wrapFocus(1, 0, false)).toBe(0);
    expect(wrapFocus(1, 0, true)).toBe(0);
  });

  it("has nothing to focus without controls", () => {
    expect(wrapFocus(0, -1, false)).toBeNull();
  });
});
