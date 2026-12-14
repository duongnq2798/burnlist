/** The draft store written by `python -m burnlist build` (version 1). */
export interface StoreDraftAction {
  type: "ban" | "pick";
  team: string;
  champion: string;
}

export interface StoreRosterEntry {
  player: string;
  champion: string;
}

export interface StoreGame {
  id: string;
  seriesId: string;
  number: number;
  patch: string | null;
  startedAt: string | null;
  blue: string;
  red: string;
  winner: string | null;
  /** The team that drafted first (made the first ban). */
  firstDrafter: string;
  draft: StoreDraftAction[];
  rosters: Record<string, StoreRosterEntry[]>;
}

export interface StoreSeries {
  id: string;
  event: string;
  stage: string;
  scheduledStart: string;
  format: string | null;
  /** Lines of the feed that were not a JSON envelope and were skipped (absent in stores built before it). */
  linesSkipped?: number;
}

export interface StoreBuild {
  builtAt: string;
  dataDir: string;
  seriesRead: number;
  gamesKept: number;
  skipped: { seriesId: string; gameId: string | null; reason: string }[];
  /** Series id to the number of feed lines skipped as not JSON (absent in stores built before it). */
  linesSkipped?: Record<string, number>;
  draftOrderDeviations: { gameId: string; indices: number[] }[];
  fearlessViolations: { seriesId: string; champion: string; games: number[] }[];
  picksMismatch: string[];
  slotStability: number;
  redDraftedFirst: number;
}

export interface Store {
  version: 1;
  build: StoreBuild;
  teams: Record<string, string>;
  players: Record<string, string>;
  series: StoreSeries[];
  games: StoreGame[];
}

/** The store, or the first problem found in it as a path and a short description. */
export type StoreCheck = { ok: true; store: Store } | { ok: false; problem: string };

/** A failed check, carrying the problem; thrown inside checkStore and caught there. */
class Problem extends Error {}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const fail = (path: string, what: string): never => { throw new Problem(`${path} is not ${what}`); };
const obj = (x: unknown, path: string) => (isObj(x) ? x : fail(path, "an object"));
const arr = (x: unknown, path: string) => (Array.isArray(x) ? x : fail(path, "an array"));
const str = (x: unknown, path: string) => { if (typeof x !== "string") fail(path, "a string"); };
const strOrNull = (x: unknown, path: string) => { if (x !== null && typeof x !== "string") fail(path, "a string or null"); };
const num = (x: unknown, path: string) => { if (typeof x !== "number" || !Number.isFinite(x)) fail(path, "a number"); };
const record = (x: unknown, path: string, each: (v: unknown, path: string) => void) => {
  for (const [k, v] of Object.entries(obj(x, path))) each(v, `${path}.${k}`);
};

function checkGame(g: unknown, at: string) {
  const o = obj(g, at);
  for (const k of ["id", "seriesId", "blue", "red", "firstDrafter"]) str(o[k], `${at}.${k}`);
  if (typeof o.number !== "number" || !Number.isInteger(o.number) || o.number < 1) fail(`${at}.number`, "an integer of 1 or more");
  for (const k of ["winner", "patch", "startedAt"]) strOrNull(o[k], `${at}.${k}`);
  arr(o.draft, `${at}.draft`).forEach((a, i) => {
    const p = `${at}.draft[${i}]`, d = obj(a, p);
    if (d.type !== "ban" && d.type !== "pick") fail(`${p}.type`, '"ban" or "pick"');
    str(d.team, `${p}.team`);
    str(d.champion, `${p}.champion`);
  });
  record(o.rosters, `${at}.rosters`, (list, p) => arr(list, p).forEach((e, i) => {
    const q = `${p}[${i}]`, r = obj(e, q);
    str(r.player, `${q}.player`);
    str(r.champion, `${q}.champion`);
  }));
}

function checkSeries(s: unknown, at: string) {
  const o = obj(s, at);
  for (const k of ["id", "event", "stage", "scheduledStart"]) str(o[k], `${at}.${k}`);
  strOrNull(o.format, `${at}.format`);
  if (o.linesSkipped !== undefined) num(o.linesSkipped, `${at}.linesSkipped`);
}

/** Check every field the app reads. The whole store is rejected on the first problem: half a store would give
 * counts that look right and are not. */
export function checkStore(x: unknown): StoreCheck {
  try {
    if (!isObj(x)) throw new Problem("the store is not an object");
    if (x.version !== 1) throw new Problem("version is not 1");
    const build = obj(x.build, "build");
    arr(build.skipped, "build.skipped");
    num(build.slotStability, "build.slotStability");
    if (build.linesSkipped !== undefined) record(build.linesSkipped, "build.linesSkipped", num);
    record(x.teams, "teams", str);
    record(x.players, "players", str);
    arr(x.series, "series").forEach((s, i) => checkSeries(s, `series[${i}]`));
    arr(x.games, "games").forEach((g, i) => checkGame(g, `games[${i}]`));
    return { ok: true, store: x as unknown as Store };
  } catch (e) {
    if (e instanceof Problem) return { ok: false, problem: e.message };
    throw e;
  }
}

export type StoreLoad = { kind: "store"; store: Store } | { kind: "missing" } | { kind: "damaged"; problem: string };

/** The store from the local server; "missing" when the server has none or cannot be reached (manual mode);
 * "damaged" with the first problem when the file is there but cannot be used. */
export async function loadStore(url = "/data/store.json"): Promise<StoreLoad> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    return { kind: "missing" };
  }
  if (!res.ok) return { kind: "missing" };
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { kind: "damaged", problem: "the file is not valid JSON" };
  }
  const r = checkStore(body);
  return r.ok ? { kind: "store", store: r.store } : { kind: "damaged", problem: r.problem };
}
