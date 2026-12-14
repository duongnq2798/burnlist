// The row of game buttons at the top of a board too wide for one row of columns.
import type { SeriesPlan } from "../plan/model";

export interface GameLink {
  gameNumber: number;
  /** "Game 4", or "Game 1, played" once its draft is entered or replayed. */
  label: string;
}

/** One button per game, for a series of more than three games: their columns wrap into rows (see .board.wrap), so
 * games 4 and 5 start below the first screen. A Bo1 or Bo3 fits in one row and gets none. */
export function gameLinks(plan: SeriesPlan): GameLink[] {
  if (plan.games.length <= 3) return [];
  return plan.games.map((g) => ({
    gameNumber: g.gameNumber,
    label: plan.played.some((p) => p.number === g.gameNumber) ? `Game ${g.gameNumber}, played` : `Game ${g.gameNumber}`,
  }));
}
