import { ROLES } from "../rules/types";
import type { SeriesPlan } from "./model";

export const STORAGE_KEY = "burnlist.series.v1";

type Result = { plan: SeriesPlan | null; error: string | null };

function isStringArray(x: unknown): x is string[] {
  return Array.isArray(x) && x.every((v) => typeof v === "string");
}

/** Shape check for a plan read from storage or a file. */
export function isSeriesPlan(x: unknown): x is SeriesPlan {
  if (!x || typeof x !== "object") return false;
  const p = x as Record<string, unknown>;
  const rules = p.rules as Record<string, unknown> | undefined;
  const team = (t: unknown) => !!t && typeof t === "object" && typeof (t as { name?: unknown }).name === "string";
  if (p.version !== 1 || !team(p.us) || !team(p.them) || !rules) return false;
  if (!["hard", "soft", "off"].includes(rules.fearless as string)) return false;
  if (![1, 3, 5].includes(rules.format as number) || typeof rules.resetOnFinalGame !== "boolean") return false;
  if (!Array.isArray(p.ourSides) || !Array.isArray(p.weDraftFirst) || !isStringArray(p.opponentLineup)) return false;
  if (!Array.isArray(p.games) || !Array.isArray(p.played)) return false;
  const gamesOk = p.games.every((g: Record<string, unknown>) =>
    typeof g?.gameNumber === "number" && isStringArray(g.bans) && isStringArray(g.expectedOpponent) &&
    typeof g.notes === "string" && !!g.picks && ROLES.every((r) => (g.picks as Record<string, unknown>)[r] !== undefined));
  const playedOk = p.played.every((g: Record<string, unknown>) =>
    typeof g?.number === "number" && typeof g.first === "string" && typeof g.second === "string" &&
    Array.isArray(g.actions) && g.actions.length === 20 && (g.source === "manual" || g.source === "replay"));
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
 * data, so they are left out. */
export function exportPlan(plan: SeriesPlan): string {
  return JSON.stringify({ ...plan, played: plan.played.filter((g) => g.source === "manual") }, null, 2);
}

export function importPlan(text: string): Result {
  try {
    const parsed: unknown = JSON.parse(text);
    if (isSeriesPlan(parsed)) return { plan: parsed, error: null };
  } catch {
    // fall through
  }
  return { plan: null, error: "That file is not a Burnlist plan." };
}
