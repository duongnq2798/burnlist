// Draft entry keyboard flow: the pure decisions behind web/src/ui/DraftEntry.tsx (in draftFlow.ts). Synthetic champions only.
import { describe, expect, it } from "vitest";
import type { PlayedGame, RuleSet } from "../rules/types";
import {
  emptyPicks, fillSlot, focusTarget, isComplete, isDirty, jumpTo, laterGameWarnings, openEntry, overlayKey, saveBlocker, stepBack,
} from "./draftFlow";

const CHAMPS = Array.from({ length: 20 }, (_, i) => `Champ${i + 1}`);
const empty = (): (string | null)[] => Array(20).fill(null);
const full = (): (string | null)[] => [...CHAMPS];

/** Fill the slots from the cursor on, in order; null is "No ban". */
function enter(entries: (string | null)[], start = empty()) {
  let s = openEntry(start);
  for (const c of entries) s = fillSlot(s, c);
  return s;
}

describe("Enter when all 20 slots are filled (1a)", () => {
  it("saves when the draft is complete and nothing blocks saving", () => {
    const s = openEntry(full());
    expect(isComplete(s)).toBe(true);
    expect(overlayKey("Enter", { complete: true, blocker: null, dirty: true, confirming: false })).toBe("save");
  });

  it("does nothing while something blocks saving, or while slots are open", () => {
    expect(overlayKey("Enter", { complete: true, blocker: "1 pick still empty", dirty: true, confirming: false })).toBe("none");
    expect(overlayKey("Enter", { complete: false, blocker: null, dirty: true, confirming: false })).toBe("none");
  });

  it("counts a deliberate no ban as filled, so a draft with an empty ban can be complete", () => {
    const s = enter([null, ...CHAMPS.slice(1)]);
    expect(s.cursor).toBe(20);
    expect(isComplete(s)).toBe(true);
  });

  it("is complete only when no slot is open, even if the cursor ran past the end", () => {
    // Jump to slot 15 and fill to the end: slots 0-14 are still open, so the cursor wraps back to slot 0.
    let s = jumpTo(openEntry(empty()), 15);
    for (const c of CHAMPS.slice(15)) s = fillSlot(s, c);
    expect(s.cursor).toBe(0);
    expect(isComplete(s)).toBe(false);
  });
});

describe("Escape (1b)", () => {
  const ctx = { complete: false, blocker: null, confirming: false };
  it("closes at once when nothing changed", () => {
    expect(isDirty(empty(), empty())).toBe(false);
    expect(overlayKey("Escape", { ...ctx, dirty: false })).toBe("close");
  });

  it("asks before discarding a changed draft", () => {
    const now = enter(["Champ1"]).actions;
    expect(isDirty(empty(), now)).toBe(true);
    expect(overlayKey("Escape", { ...ctx, dirty: true })).toBe("ask");
  });

  it("a second Escape while asking keeps editing, it does not discard", () => {
    expect(overlayKey("Escape", { ...ctx, dirty: true, confirming: true })).toBe("keep");
    expect(overlayKey("Enter", { ...ctx, complete: true, dirty: true, confirming: true })).toBe("none");
  });

  it("a draft changed and changed back is not dirty", () => {
    const s = stepBack(enter(["Champ1"]));
    expect(isDirty(empty(), s.actions)).toBe(false);
  });
});

describe("Backspace steps back one slot at a time, including a no ban (1c)", () => {
  it("clears the no ban first, not the champion before it", () => {
    let s = enter(["Champ1", null]); // ban 1 Champ1, ban 2 no ban; cursor on slot 2
    expect(s.cursor).toBe(2);
    s = stepBack(s);
    expect(s.cursor).toBe(1);
    expect(s.actions[0]).toBe("Champ1");
    expect(s.noBan[1]).toBe(false);
    s = stepBack(s);
    expect(s.cursor).toBe(0);
    expect(s.actions[0]).toBeNull();
  });

  it("keeps actions as 20 champions or nulls", () => {
    const s = enter(["Champ1", null, "Champ3"]);
    expect(s.actions).toHaveLength(20);
    expect(s.actions.slice(0, 3)).toEqual(["Champ1", null, "Champ3"]);
  });

  it("does nothing at the first slot", () => {
    const s = openEntry(empty());
    expect(stepBack(s)).toEqual(s);
  });

  it("reads an opened draft's empty bans before its last filled slot as no ban", () => {
    const start = empty();
    start[0] = "Champ1"; start[2] = "Champ3"; // slot 1 empty between filled slots
    const s = openEntry(start);
    expect(s.noBan[1]).toBe(true);
    expect(s.cursor).toBe(3);
    expect(stepBack(stepBack(s)).cursor).toBe(1);
  });

  it("No ban is only for ban slots", () => {
    const s = jumpTo(openEntry(empty()), 6); // slot 6 is pick 1
    expect(fillSlot(s, null)).toEqual(s);
  });
});

describe("Save needs all ten picks (1d)", () => {
  it("counts the empty pick slots and ignores empty bans", () => {
    expect(emptyPicks(empty())).toBe(10);
    const a = full(); a[0] = null; a[1] = null;
    expect(emptyPicks(a)).toBe(0);
    const b = full(); b[6] = null; b[7] = null; b[19] = null;
    expect(emptyPicks(b)).toBe(3);
  });

  it("says why Save is not allowed", () => {
    const b = full(); b[6] = null; b[7] = null; b[19] = null;
    expect(saveBlocker(b, 0)).toBe("3 picks still empty");
    const c = full(); c[6] = null;
    expect(saveBlocker(c, 0)).toBe("1 pick still empty");
    expect(saveBlocker(full(), 2)).toBe("2 problems to fix");
    expect(saveBlocker(full(), 1)).toBe("1 problem to fix");
  });

  it("allows Save with all picks filled and empty bans", () => {
    const a = full(); a[0] = null; a[12] = null;
    expect(saveBlocker(a, 0)).toBeNull();
  });
});

describe("Where keyboard focus goes (1e)", () => {
  it("goes to the search box while a slot is open", () => {
    expect(focusTarget({ cursor: 0, confirming: false })).toBe("search");
    expect(focusTarget({ cursor: 19, confirming: false })).toBe("search");
  });

  it("goes to the dialog when every slot is set, so Enter still saves", () => {
    expect(focusTarget({ cursor: 20, confirming: false })).toBe("dialog");
  });

  it("goes to Keep editing while the discard question is open", () => {
    expect(focusTarget({ cursor: 3, confirming: true })).toBe("keep");
    expect(focusTarget({ cursor: 20, confirming: true })).toBe("keep");
  });

  it("goes back where the user was when the question closes without discarding", () => {
    const s = enter(["Champ1", "Champ2"]);
    expect(focusTarget({ cursor: s.cursor, confirming: true })).toBe("keep");
    expect(focusTarget({ cursor: s.cursor, confirming: false })).toBe("search");
    const done = openEntry(full());
    expect(focusTarget({ cursor: done.cursor, confirming: false })).toBe("dialog");
  });
});

describe("Warning about later played games (4)", () => {
  const hard: RuleSet = { fearless: "hard", resetOnFinalGame: false, format: 3 };
  const names: Record<string, string> = { "T-ALPHA": "Alpha", "T-BRAVO": "Bravo" };
  const nameOf = (t: string) => names[t] ?? t;
  /** A game with the given champions at the given action indices; 6 is the first drafter's first pick. */
  const game = (number: number, first: string, second: string, at: Record<number, string>): PlayedGame => ({
    number, first, second, blue: first, source: "manual",
    actions: Array.from({ length: 20 }, (_, i) => at[i] ?? null),
  });
  const g2 = game(2, "T-BRAVO", "T-ALPHA", { 6: "Azir", 7: "Vi" });

  it("names the later game and the problem, worded by validateDraft", () => {
    const g1 = game(1, "T-ALPHA", "T-BRAVO", { 6: "Azir" });
    expect(laterGameWarnings(hard, [g2], g1, nameOf)).toEqual(["Game 2 would then have a problem: Azir was picked by Alpha in game 1"]);
  });

  it("is empty when the game being entered gives no later game a problem", () => {
    expect(laterGameWarnings(hard, [g2], game(1, "T-ALPHA", "T-BRAVO", { 6: "Ahri" }), nameOf)).toEqual([]);
    expect(laterGameWarnings(hard, [], game(1, "T-ALPHA", "T-BRAVO", { 6: "Azir" }), nameOf)).toEqual([]);
  });

  it("uses the draft being entered, not the saved version of the same game", () => {
    const saved = game(1, "T-ALPHA", "T-BRAVO", { 6: "Azir" });
    expect(laterGameWarnings(hard, [saved, g2], game(1, "T-ALPHA", "T-BRAVO", { 6: "Ahri" }), nameOf)).toEqual([]);
  });

  it("says nothing about earlier games, which today's checks already cover", () => {
    const g3 = game(3, "T-ALPHA", "T-BRAVO", { 6: "Vi" });
    expect(laterGameWarnings(hard, [g2], g3, nameOf)).toEqual([]);
  });

  it("lists one line per problem", () => {
    const g1 = game(1, "T-ALPHA", "T-BRAVO", { 6: "Azir", 7: "Vi" });
    expect(laterGameWarnings(hard, [g2], g1, nameOf)).toEqual([
      "Game 2 would then have a problem: Azir was picked by Alpha in game 1",
      "Game 2 would then have a problem: Vi was picked by Bravo in game 1",
    ]);
  });
});
