// Keyboard focus in the pop-ups (the draft entry and the replay picker). They are modal, so Tab wraps round inside
// them instead of reaching the board they cover.
import type { KeyboardEvent } from "react";

/** Where Tab (or Shift+Tab with `shift`) should move focus among a pop-up's `count` focusable controls, when the
 * one at `index` has focus (-1: none of them, e.g. the pop-up itself). An index to focus, or null to let the
 * browser move focus as usual. */
export function wrapFocus(count: number, index: number, shift: boolean): number | null {
  if (count === 0) return null;
  if (index < 0) return shift ? count - 1 : 0;
  if (!shift && index === count - 1) return 0;
  if (shift && index === 0) return count - 1;
  return null;
}

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex='-1'])";

/** The controls Tab can reach inside `root`, in document order: enabled and shown. */
function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0 && !el.closest("[hidden]"));
}

/** onKeyDown handler part for a pop-up: keeps Tab and Shift+Tab inside it. True when it moved focus. */
export function trapTab(e: KeyboardEvent<HTMLElement>): boolean {
  if (e.key !== "Tab") return false;
  const list = focusables(e.currentTarget);
  const to = wrapFocus(list.length, list.indexOf(document.activeElement as HTMLElement), e.shiftKey);
  if (to === null) {
    if (list.length > 0) return false;
    e.preventDefault(); // nothing to focus inside: stay put rather than leave the pop-up
    return true;
  }
  e.preventDefault();
  list[to]!.focus();
  return true;
}

/** How a pop-up closed. */
export type PopupClose =
  | { popup: "draft"; how: "cancel" | "save"; gameNumber: number }
  | { popup: "replay"; how: "cancel" | "pick" };

/** Where focus goes when a pop-up closes: the button that opened it, the game's "Enter game N draft" button, the
 * game's column heading, or the "Replay a real series" button. */
export type FocusReturn = "opener" | "enter-draft" | "game-heading" | "replay-button";

/** Escape or Cancel go back to the opening button; saving a draft goes to that game's Enter draft button, or its
 * column when the button is gone (the game is now played); choosing a series goes to "Replay a real series".
 * Whatever is no longer on the page falls back to the next of these. */
export function returnFocus(close: PopupClose, page: { openerOnPage: boolean; enterDraftOnPage: boolean }): FocusReturn {
  if (close.how === "cancel" && page.openerOnPage) return "opener";
  if (close.popup === "replay") return "replay-button";
  return page.enterDraftOnPage ? "enter-draft" : "game-heading";
}
