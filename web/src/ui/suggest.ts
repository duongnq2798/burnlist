import { championKey, searchChampions } from "../data/champions";
import type { Burn } from "../rules/types";

export interface Suggestion {
  champion: string;
  /** Why the champion is burned ("picked by Team in game N"), or null when it is free. */
  note: string | null;
}

const MAX = 8;

/** Suggestions of a plan box: the free matches first, in search order, then the burned ones with their reason.
 * A plan may hold a burned champion (the board then shows the conflict), so burned champions are offered, not
 * hidden. Champions in `exclude` (already in this box) are left out. At most eight, free ones first. */
export function planSuggestions(
  champions: string[],
  query: string,
  exclude: Set<string>,
  burned?: Map<string, Burn>,
  nameOf: (team: string) => string = (t) => t,
): Suggestion[] {
  const matches = searchChampions(champions, query, exclude, Infinity);
  const free: Suggestion[] = [];
  const gone: Suggestion[] = [];
  for (const champion of matches) {
    const burn = burned?.get(championKey(champion));
    if (burn) gone.push({ champion, note: `picked by ${nameOf(burn.team)} in game ${burn.gameNumber}` });
    else free.push({ champion, note: null });
  }
  return [...free, ...gone].slice(0, MAX);
}
