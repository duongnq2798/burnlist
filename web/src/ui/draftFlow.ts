// The decisions behind the draft entry overlay (DraftEntry.tsx), as pure functions.
// `actions` keeps the saved shape, (string | null)[20]; which empty ban slots were left empty on purpose
// ("No ban") is tracked here, in `noBan`, and never saved.
import { STANDARD_ORDER } from "../rules/draftOrder";
import { seriesProblems } from "../rules/engine";
import type { PlayedGame, RuleSet } from "../rules/types";

export interface EntryState {
  actions: (string | null)[];
  /** Slots deliberately left empty with "No ban". */
  noBan: boolean[];
  /** The slot being entered; 20 when every slot is set. */
  cursor: number;
}

const isBan = (i: number) => STANDARD_ORDER[i]?.type === "ban";

function isSet(s: Pick<EntryState, "actions" | "noBan">, i: number): boolean {
  return !!s.actions[i] || s.noBan[i] === true;
}

/** The first open slot from `from` on, wrapping round to the start; 20 when none is open. */
function nextOpen(s: Pick<EntryState, "actions" | "noBan">, from: number): number {
  for (let k = 0; k < 20; k++) {
    const i = (from + k) % 20;
    if (!isSet(s, i)) return i;
  }
  return 20;
}

/** The overlay's state for a draft as saved. Empty bans before the last filled slot were left empty on purpose. */
export function openEntry(actions: (string | null)[]): EntryState {
  const lastFilled = actions.reduce<number>((last, c, i) => (c ? i : last), -1);
  const noBan = actions.map((c, i) => !c && isBan(i) && i < lastFilled);
  const s = { actions: [...actions], noBan };
  return { ...s, cursor: nextOpen(s, 0) };
}

export function isComplete(s: EntryState): boolean {
  return nextOpen(s, 0) === 20;
}

/** Put a champion, or "No ban" (null, ban slots only), in the cursor's slot and move to the next open slot. */
export function fillSlot(s: EntryState, champion: string | null): EntryState {
  if (s.cursor >= 20 || (champion === null && !isBan(s.cursor))) return s;
  const actions = s.actions.map((c, i) => (i === s.cursor ? champion : c));
  const noBan = s.noBan.map((b, i) => (i === s.cursor ? champion === null : b));
  return { actions, noBan, cursor: nextOpen({ actions, noBan }, s.cursor + 1) };
}

/** Backspace in an empty box: clear the nearest set slot before the cursor, a "No ban" included, and go there. */
export function stepBack(s: EntryState): EntryState {
  let prev = -1;
  for (let i = Math.min(s.cursor, 20) - 1; i >= 0; i--) if (isSet(s, i)) { prev = i; break; }
  if (prev < 0) return s;
  return {
    actions: s.actions.map((c, i) => (i === prev ? null : c)),
    noBan: s.noBan.map((b, i) => (i === prev ? false : b)),
    cursor: prev,
  };
}

export function jumpTo(s: EntryState, i: number): EntryState {
  return { ...s, cursor: i };
}

/** Whether the draft differs from the one the overlay opened with. */
export function isDirty(initial: (string | null)[], actions: (string | null)[]): boolean {
  return actions.some((c, i) => (c ?? null) !== (initial[i] ?? null));
}

export function emptyPicks(actions: (string | null)[]): number {
  return STANDARD_ORDER.filter((slot, i) => slot.type === "pick" && !actions[i]).length;
}

/** Why Save is not allowed, or null when it is: every pick filled and no blocking problem. Bans may stay empty. */
export function saveBlocker(actions: (string | null)[], blockingProblems: number): string | null {
  const picks = emptyPicks(actions);
  if (picks > 0) return `${picks} ${picks === 1 ? "pick" : "picks"} still empty`;
  if (blockingProblems > 0) return `${blockingProblems} ${blockingProblems === 1 ? "problem" : "problems"} to fix`;
  return null;
}

/** What a key pressed in the overlay (outside the search box) does. */
export type KeyOutcome = "save" | "close" | "ask" | "keep" | "none";

export function overlayKey(
  key: string,
  ctx: { complete: boolean; blocker: string | null; dirty: boolean; confirming: boolean },
): KeyOutcome {
  if (key === "Escape") return ctx.confirming ? "keep" : ctx.dirty ? "ask" : "close";
  if (key === "Enter" && !ctx.confirming && ctx.complete && ctx.blocker === null) return "save";
  return "none";
}

/** Where keyboard focus belongs: Keep editing while the discard question is open, else the search box
 * while a slot is open, else the dialog itself so Enter and Escape still reach it. */
export type FocusTarget = "search" | "dialog" | "keep";

export function focusTarget(ctx: { cursor: number; confirming: boolean }): FocusTarget {
  if (ctx.confirming) return "keep";
  return ctx.cursor < 20 ? "search" : "dialog";
}

/** What saving `game` would do to the later played games of the series: one line per problem it would give them,
 * worded by validateDraft ("Game 2 would then have a problem: Azir was picked by Alpha in game 1"). A warning only;
 * the user may be fixing an earlier game first. `played` may hold the saved version of `game`; it is replaced. */
export function laterGameWarnings(rules: RuleSet, played: PlayedGame[], game: PlayedGame, name: (team: string) => string): string[] {
  const after = [...played.filter((g) => g.number !== game.number), game];
  return [...seriesProblems(rules, after, name).entries()]
    .filter(([n]) => n > game.number)
    .flatMap(([n, problems]) => problems.map((p) => `Game ${n} would then have a problem: ${p.message}`));
}
