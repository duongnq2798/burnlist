import type { Store, StoreGame } from "../data/store";
import { STANDARD_ORDER, teamAt } from "../rules/draftOrder";
import type { PlayedGame, RuleSet } from "../rules/types";
import { newSeries, type SeriesPlan } from "../plan/model";
import { latestLineup } from "../stats/scouting";

/** RuleSet format from GRID's "best-of-N", or from the number of games when the format is missing. */
export function formatFromStore(format: string | null, games: number): RuleSet["format"] {
  const n = format ? Number(/best-of-(\d+)/.exec(format)?.[1] ?? NaN) : NaN;
  const want = Number.isFinite(n) ? n : games;
  return want <= 1 ? 1 : want <= 3 ? 3 : 5;
}

/** The store's draft placed in the standard slots: index i of the result is STANDARD_ORDER[i]. For each team and
 * action type, the team's actions of that type, in GRID order, fill the standard slots of that team's drafting
 * position and that type, in order. So a game whose GRID order swaps two actions (a team banning before its last
 * early pick) still has its picks in pick slots and each ban with the team that made it. A ban recorded without a
 * champion stays null in its slot.
 * When the actions do not fit the standard slots this way (a team has more or fewer actions of a type than the
 * standard order gives it, or an action names a team not in the game), the GRID sequence order is kept instead, so
 * no champion is dropped. */
function standardSlots(g: StoreGame, second: string): (string | null)[] {
  const sequence = g.draft.map((a) => a.champion || null);
  const queues = new Map<string, (string | null)[]>();
  for (const a of g.draft) {
    const drafter = a.team === g.firstDrafter ? "first" : a.team === second ? "second" : null;
    if (drafter === null) return sequence;
    const key = `${drafter} ${a.type}`;
    queues.set(key, [...(queues.get(key) ?? []), a.champion || null]);
  }
  const slots: (string | null)[] = [];
  for (const slot of STANDARD_ORDER) {
    const queue = queues.get(`${slot.drafter} ${slot.type}`);
    if (!queue || queue.length === 0) return sequence;
    slots.push(queue.shift()!);
  }
  return [...queues.values()].some((q) => q.length > 0) ? sequence : slots;
}

export function playedFromStore(g: StoreGame): PlayedGame {
  const second = g.firstDrafter === g.blue ? g.red : g.blue;
  return {
    number: g.number,
    first: g.firstDrafter,
    second,
    blue: g.blue,
    actions: standardSlots(g, second),
    source: "replay",
  };
}

/** A series from the store, seen from `us`: the plan (nothing played yet) and its real games, queued. */
export function seriesFromStore(store: Store, seriesId: string, us: string): { plan: SeriesPlan; queue: PlayedGame[] } {
  const games = store.games.filter((g) => g.seriesId === seriesId).sort((a, b) => a.number - b.number);
  const info = store.series.find((s) => s.id === seriesId);
  const first = games[0];
  const them = first ? (first.blue === us ? first.red : first.blue) : "";
  const format = formatFromStore(info?.format ?? null, games.length);
  const plan = newSeries(
    { id: us, name: store.teams[us] ?? us },
    { id: them, name: store.teams[them] ?? them },
    { fearless: "hard", resetOnFinalGame: false, format },
  );
  // Game numbers can have gaps in the data (a game GRID marked invalid), so place each by its number.
  const inSeries = games.filter((g) => g.number >= 1 && g.number <= format);
  for (const g of inSeries) {
    plan.ourSides[g.number - 1] = g.blue === us ? "blue" : "red";
    plan.weDraftFirst[g.number - 1] = g.firstDrafter === us;
  }
  plan.replayOf = seriesId;
  plan.opponentLineup = first ? (first.rosters[them] ?? []).map((e) => e.player) : latestLineup(store, them);
  return { plan, queue: inSeries.map(playedFromStore) };
}

export interface PickRecord {
  champion: string;
  gameNumber: number;
}

/** Each team's picks, game by game, in draft order. */
export function picksByTeam(played: PlayedGame[]): Map<string, PickRecord[]> {
  const out = new Map<string, PickRecord[]>();
  for (const g of [...played].sort((a, b) => a.number - b.number)) {
    g.actions.forEach((champion, i) => {
      if (!champion || STANDARD_ORDER[i]?.type !== "pick") return;
      const team = teamAt(g, i);
      const list = out.get(team) ?? [];
      list.push({ champion, gameNumber: g.number });
      out.set(team, list);
    });
  }
  return out;
}
