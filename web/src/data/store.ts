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

export function isStore(x: unknown): x is Store {
  if (!x || typeof x !== "object") return false;
  const s = x as Partial<Store>;
  return s.version === 1 && Array.isArray(s.games) && Array.isArray(s.series) && !!s.build && !!s.teams && !!s.players;
}

/** The store from the local server, or null when there is none (manual mode). */
export async function loadStore(url = "/data/store.json"): Promise<Store | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const body: unknown = await res.json();
    return isStore(body) ? body : null;
  } catch {
    return null;
  }
}
