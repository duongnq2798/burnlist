// Keyboard focus in the pop-ups (DraftEntry, ReplayPicker): the pure rules, without a DOM.
import { describe, expect, it } from "vitest";
import { returnFocus, wrapFocus } from "./popupFocus";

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

describe("returnFocus", () => {
  const on = { openerOnPage: true, enterDraftOnPage: true };

  it("goes back to the opening button when a pop-up closes by Escape or Cancel", () => {
    expect(returnFocus({ popup: "draft", how: "cancel", gameNumber: 1 }, on)).toBe("opener");
    expect(returnFocus({ popup: "replay", how: "cancel" }, on)).toBe("opener");
  });

  it("goes to the game's Enter draft button after saving, or to its column when that button is gone", () => {
    expect(returnFocus({ popup: "draft", how: "save", gameNumber: 2 }, on)).toBe("enter-draft");
    expect(returnFocus({ popup: "draft", how: "save", gameNumber: 2 }, { ...on, enterDraftOnPage: false })).toBe("game-heading");
  });

  it("goes to the Replay a real series button once a series is chosen", () => {
    expect(returnFocus({ popup: "replay", how: "pick" }, on)).toBe("replay-button");
  });

  it("falls back when the opening button is no longer on the page", () => {
    const gone = { openerOnPage: false, enterDraftOnPage: true };
    expect(returnFocus({ popup: "draft", how: "cancel", gameNumber: 1 }, gone)).toBe("enter-draft");
    expect(returnFocus({ popup: "draft", how: "cancel", gameNumber: 1 }, { ...gone, enterDraftOnPage: false })).toBe("game-heading");
    expect(returnFocus({ popup: "replay", how: "cancel" }, gone)).toBe("replay-button");
  });
});
