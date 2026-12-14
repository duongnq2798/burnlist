// The list in "Replay a real series": which series match the filter, in what order, and how many are shown.
import type { Store } from "../data/store";

/** How many series the list shows until "Show all" is pressed. */
export const REPLAY_LIMIT = 40;

export interface ReplayRow {
  seriesId: string;
  /** YYYY-MM-DD of the scheduled start. */
  date: string;
  event: string;
  games: number;
  /** The teams on blue and red side in the series' first game. */
  a: string;
  b: string;
}

/** The series of two or more games whose team names or event contain `query` (any case; a blank query matches all),
 * newest first, cut to `limit` rows (null: no limit), with the number that matched before the cut. */
export function replayRows(store: Store, query: string, limit: number | null): { rows: ReplayRow[]; matched: number } {
  const q = query.trim().toLowerCase();
  const all = store.series
    .map((s) => {
      const games = store.games.filter((g) => g.seriesId === s.id);
      const first = games[0];
      return first ? { s, games: games.length, a: first.blue, b: first.red } : null;
    })
    .filter((r): r is NonNullable<typeof r> => r !== null && r.games > 1)
    .filter((r) => !q || [store.teams[r.a], store.teams[r.b], r.s.event].some((t) => t?.toLowerCase().includes(q)))
    .sort((x, y) => y.s.scheduledStart.localeCompare(x.s.scheduledStart));
  const shown = limit === null ? all : all.slice(0, limit);
  return {
    rows: shown.map((r) => ({ seriesId: r.s.id, date: r.s.scheduledStart.slice(0, 10), event: r.s.event, games: r.games, a: r.a, b: r.b })),
    matched: all.length,
  };
}

/** The line under the filter when the list is cut; null when every match is shown. */
export function replayListNote(matched: number, shown: number): string | null {
  return matched > shown ? `${matched} series match; the newest ${shown} are shown. Type a team or event to narrow the list.` : null;
}
