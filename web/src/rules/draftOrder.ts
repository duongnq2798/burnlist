import type { ActionType, Drafter } from "./types";

const s = (drafter: Drafter, type: ActionType) => ({ drafter, type }) as const;

/** The standard tournament draft, index 0-19, by drafting position. The team drafting first is usually, but
 * not always, on blue side (in the GRID data, some 2026 games had the red-side team drafting first). */
export const STANDARD_ORDER: readonly { drafter: Drafter; type: ActionType }[] = [
  s("first", "ban"), s("second", "ban"), s("first", "ban"), s("second", "ban"), s("first", "ban"), s("second", "ban"),
  s("first", "pick"), s("second", "pick"), s("second", "pick"), s("first", "pick"), s("first", "pick"), s("second", "pick"),
  s("second", "ban"), s("first", "ban"), s("second", "ban"), s("first", "ban"),
  s("second", "pick"), s("first", "pick"), s("first", "pick"), s("second", "pick"),
];

/** 1-based ordinal of a pick slot among the ten picks, or 0 for a ban slot. */
export function pickOrdinal(index: number): number {
  if (STANDARD_ORDER[index]?.type !== "pick") return 0;
  return STANDARD_ORDER.slice(0, index + 1).filter((x) => x.type === "pick").length;
}

export function teamAt(game: { first: string; second: string }, index: number): string {
  return STANDARD_ORDER[index]?.drafter === "first" ? game.first : game.second;
}
