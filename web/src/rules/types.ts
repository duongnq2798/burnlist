export type Side = "blue" | "red";
export type ActionType = "ban" | "pick";
export type Drafter = "first" | "second";
export type Role = "top" | "jungle" | "mid" | "bot" | "support";
export const ROLES: readonly Role[] = ["top", "jungle", "mid", "bot", "support"];

export interface RuleSet {
  /** hard: picks burn for both teams; soft: picks burn only for the team that made them; off: standard draft. */
  fearless: "hard" | "soft" | "off";
  /** Clear the burned list in the last possible game (game 3 of a Bo3, game 5 of a Bo5). */
  resetOnFinalGame: boolean;
  format: 1 | 3 | 5;
}

/** A game of the series as drafted. `actions` has 20 entries in draft order: a champion name or null.
 * `first`/`second` are the teams in drafting order; `blue` is the team on blue side (display only). */
export interface PlayedGame {
  number: number;
  first: string;
  second: string;
  blue: string;
  actions: (string | null)[];
  source: "manual" | "replay";
}

export interface Burn {
  champion: string;
  team: string;
  gameNumber: number;
}

export interface RolePlan {
  main: string | null;
  backups: string[];
}

export interface GamePlan {
  gameNumber: number;
  bans: string[];
  picks: Record<Role, RolePlan>;
  expectedOpponent: string[];
  notes: string;
}

export interface DraftProblem {
  index: number;
  kind: "duplicate" | "unavailable" | "gap";
  message: string;
}

export interface PlanConflict {
  gameNumber: number;
  champion: string;
  kind: "burned" | "planned-twice" | "if-they-pick";
  message: string;
}
