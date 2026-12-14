import { ROLES } from "../rules/types";
import type { GamePlan, PlayedGame, Role, RolePlan, RuleSet, Side } from "../rules/types";

export interface TeamRef {
  /** Team id in the store, when the team comes from GRID data. */
  id?: string;
  name: string;
}

export interface SeriesPlan {
  version: 1;
  us: TeamRef;
  them: TeamRef;
  rules: RuleSet;
  /** Our side in each game (display). */
  ourSides: Side[];
  /** Whether we draft first in each game (the draft order follows this, not the side). */
  weDraftFirst: boolean[];
  games: GamePlan[];
  played: PlayedGame[];
  /** Opposing players whose pools the scouting panel shows: store player ids, or names typed for players the store does not know. */
  opponentLineup: string[];
  /** The store series this plan replays, so the scouting window can end before it. Kept in browser storage,
   *  never exported or imported: a plan file holds only the user's own plans and games. */
  replayOf?: string;
}

export function emptyGamePlan(gameNumber: number): GamePlan {
  const picks = Object.fromEntries(ROLES.map((r) => [r, { main: null, backups: [] } as RolePlan])) as Record<Role, RolePlan>;
  return { gameNumber, bans: [], picks, expectedOpponent: [], notes: "" };
}

export function newSeries(us: TeamRef, them: TeamRef, rules: RuleSet): SeriesPlan {
  const n = rules.format;
  return {
    version: 1,
    us,
    them,
    rules,
    ourSides: Array.from({ length: n }, () => "blue"),
    weDraftFirst: Array.from({ length: n }, () => true),
    games: Array.from({ length: n }, (_, i) => emptyGamePlan(i + 1)),
    played: [],
    opponentLineup: [],
  };
}

/** The identifier used for a team in the rules engine: its store id, or its typed name. */
export function teamKey(t: TeamRef): string {
  return t.id ?? t.name;
}

/** Whether the plan holds work of the user's own, which would be lost if it were replaced: any ban, main pick,
 * backup, expected opponent pick or note (not just spaces) in any game, or a game entered by hand. Games replayed
 * from GRID data are not: they can be replayed again. */
export function holdsWork(plan: SeriesPlan): boolean {
  const inGames = plan.games.some((g) =>
    g.bans.length > 0 || g.expectedOpponent.length > 0 || g.notes.trim() !== "" ||
    ROLES.some((r) => g.picks[r].main !== null || g.picks[r].backups.length > 0));
  return inGames || plan.played.some((g) => g.source === "manual");
}

/** The plan without played game `n`, and the game taken out (null, and the same plan, when it was not played). */
export function clearPlayed(plan: SeriesPlan, n: number): { plan: SeriesPlan; cleared: PlayedGame | null } {
  const cleared = plan.played.find((g) => g.number === n) ?? null;
  return cleared ? { plan: { ...plan, played: plan.played.filter((g) => g !== cleared) }, cleared } : { plan, cleared };
}

/** The plan with a cleared game put back exactly as it was, in game order; null when a draft for that game has been
 * entered since, which Undo must not overwrite. */
export function restorePlayed(plan: SeriesPlan, game: PlayedGame): SeriesPlan | null {
  if (plan.played.some((g) => g.number === game.number)) return null;
  return { ...plan, played: [...plan.played, game].sort((a, b) => a.number - b.number) };
}
