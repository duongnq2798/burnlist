// What the board shows of the coach's plan under a game that has been played: the parts that hold something.
import { ROLES } from "../rules/types";
import type { GamePlan, Role } from "../rules/types";

export interface PlanSummary {
  bans: string[];
  /** Only the roles with a main pick or a backup, in role order. */
  picks: { role: Role; main: string | null; backups: string[] }[];
  expected: string[];
  /** Trimmed; null when blank. */
  notes: string | null;
}

/** The plan of game `g` for reading under its played draft; null when the plan holds nothing (notes of only spaces
 * count as nothing), so nothing extra shows. */
export function planSummary(g: GamePlan): PlanSummary | null {
  const picks = ROLES.filter((r) => g.picks[r].main !== null || g.picks[r].backups.length > 0)
    .map((role) => ({ role, main: g.picks[role].main, backups: g.picks[role].backups }));
  const notes = g.notes.trim() || null;
  if (g.bans.length === 0 && picks.length === 0 && g.expectedOpponent.length === 0 && notes === null) return null;
  return { bans: g.bans, picks, expected: g.expectedOpponent, notes };
}
