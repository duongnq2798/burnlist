import { ROLES } from "../rules/types";
import { teamKey, type SeriesPlan } from "./model";

export const STORAGE_KEY = "burnlist.series.v1";
/** The plan the current one replaced, kept so it can be brought back. One plan only. */
export const PREVIOUS_KEY = "burnlist.series.previous.v1";

type Result = { plan: SeriesPlan | null; error: string | null };

function isStringArray(x: unknown): x is string[] {
  return Array.isArray(x) && x.every((v) => typeof v === "string");
}

const isName = (v: unknown) => typeof v === "string";
const isNameOrEmpty = (v: unknown) => v === null || typeof v === "string";

function isRolePlan(x: unknown): boolean {
  if (!x || typeof x !== "object") return false;
  const r = x as Record<string, unknown>;
  return isNameOrEmpty(r.main) && isStringArray(r.backups);
}

/** A plan read from storage or a file: its shape down to every name, and its games fitting together (planProblem),
 * so a damaged file is rejected here instead of breaking the board later. */
export function isSeriesPlan(x: unknown): x is SeriesPlan {
  return hasPlanShape(x) && planProblem(x) === null;
}

/** What makes a well-shaped plan's games not fit together, or null: the plan for game i must be numbered i, no game
 * may be entered twice, and each played game must be between the plan's two teams (first and second are the two
 * teams, each once, by teamKey: a store id for a team from the data, as in a replayed game, else the typed name;
 * blue is one of them). */
export function planProblem(plan: SeriesPlan): string | null {
  const misnumbered = plan.games.findIndex((g, i) => g.gameNumber !== i + 1);
  if (misnumbered >= 0) return `the plan for game ${misnumbered + 1} is numbered ${plan.games[misnumbered]!.gameNumber}`;
  const seen = new Set<number>();
  for (const g of [...plan.played].sort((a, b) => a.number - b.number)) {
    if (seen.has(g.number)) return `game ${g.number} is entered twice`;
    seen.add(g.number);
  }
  const us = teamKey(plan.us);
  const them = teamKey(plan.them);
  for (const g of plan.played) {
    const pair = (g.first === us && g.second === them) || (g.first === them && g.second === us);
    if (!pair || (g.blue !== us && g.blue !== them)) return `game ${g.number} is not between ${plan.us.name} and ${plan.them.name}`;
  }
  return null;
}

/** Shape check, down to every name. */
function hasPlanShape(x: unknown): x is SeriesPlan {
  if (!x || typeof x !== "object") return false;
  const p = x as Record<string, unknown>;
  const rules = p.rules as Record<string, unknown> | undefined;
  const team = (t: unknown) => !!t && typeof t === "object" && isName((t as { name?: unknown }).name);
  if (p.version !== 1 || !team(p.us) || !team(p.them) || !rules || typeof rules !== "object") return false;
  if (!["hard", "soft", "off"].includes(rules.fearless as string)) return false;
  const format = rules.format;
  if (format !== 1 && format !== 3 && format !== 5) return false;
  if (typeof rules.resetOnFinalGame !== "boolean") return false;
  const inSeries = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= format;
  const perGame = (a: unknown, ok: (v: unknown) => boolean) => Array.isArray(a) && a.length === format && a.every(ok);
  if (!perGame(p.ourSides, (v) => v === "blue" || v === "red")) return false;
  if (!perGame(p.weDraftFirst, (v) => typeof v === "boolean")) return false;
  if (!isStringArray(p.opponentLineup)) return false;
  if (p.replayOf !== undefined && typeof p.replayOf !== "string") return false;
  if (!Array.isArray(p.games) || p.games.length !== format || !Array.isArray(p.played)) return false;
  const gamesOk = p.games.every((g: unknown) => {
    if (!g || typeof g !== "object") return false;
    const o = g as Record<string, unknown>;
    const picks = o.picks as Record<string, unknown> | null | undefined;
    return inSeries(o.gameNumber) && isStringArray(o.bans) && isStringArray(o.expectedOpponent) &&
      typeof o.notes === "string" && !!picks && typeof picks === "object" && ROLES.every((r) => isRolePlan(picks[r]));
  });
  const playedOk = p.played.every((g: unknown) => {
    if (!g || typeof g !== "object") return false;
    const o = g as Record<string, unknown>;
    return inSeries(o.number) && isName(o.first) && isName(o.second) && isName(o.blue) &&
      Array.isArray(o.actions) && o.actions.length === 20 && o.actions.every(isNameOrEmpty) &&
      (o.source === "manual" || o.source === "replay");
  });
  return gamesOk && playedOk;
}

export function saveLocal(plan: SeriesPlan, storage: Storage = localStorage): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(plan));
}

export function loadLocal(storage: Storage = localStorage): Result {
  const text = storage.getItem(STORAGE_KEY);
  if (text === null) return { plan: null, error: null };
  try {
    const parsed: unknown = JSON.parse(text);
    if (isSeriesPlan(parsed)) return { plan: parsed, error: null };
  } catch {
    // fall through
  }
  return { plan: null, error: "The saved series could not be read, so a new one was started." };
}

/** A plan file to share: the coach's own plans and manually entered games. Replayed games come from GRID
 * data, so they are left out, and so is the id of the replayed series. */
export function exportPlan(plan: SeriesPlan): string {
  const { replayOf: _, ...own } = plan;
  return JSON.stringify({ ...own, played: plan.played.filter((g) => g.source === "manual") }, null, 2);
}

export function importPlan(text: string): Result {
  try {
    const parsed: unknown = JSON.parse(text);
    const problem = hasPlanShape(parsed) ? planProblem(parsed) : null;
    if (problem) return { plan: null, error: `That file is not a usable Burnlist plan: ${problem}.` };
    if (isSeriesPlan(parsed)) {
      // An imported plan is not a replay here, whatever the file says.
      const { replayOf: _, ...plan } = parsed;
      return { plan, error: null };
    }
  } catch {
    // fall through
  }
  return { plan: null, error: "That file is not a Burnlist plan." };
}

/** Keep `plan` as the previous plan, replacing any kept before. */
export function savePrevious(plan: SeriesPlan, storage: Storage = localStorage): void {
  storage.setItem(PREVIOUS_KEY, JSON.stringify(plan));
}

/** The previous plan, or null when there is none or the stored value is not a plan. */
export function loadPrevious(storage: Storage = localStorage): SeriesPlan | null {
  const text = storage.getItem(PREVIOUS_KEY);
  if (text === null) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    return isSeriesPlan(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearPrevious(storage: Storage = localStorage): void {
  storage.removeItem(PREVIOUS_KEY);
}
