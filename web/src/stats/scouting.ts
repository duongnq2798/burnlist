import type { Store, StoreGame } from "../data/store";
import { championKey } from "../rules/key";
import type { Burn, Drafter } from "../rules/types";
import { rate, type Rate } from "./wilson";

export interface Window {
  events?: string[];
  /** Inclusive YYYY-MM-DD bounds on the game's start date. */
  from?: string;
  to?: string;
  patches?: string[];
}

export interface ChampionRate {
  champion: string;
  rate: Rate;
}

export interface PoolEntry {
  champion: string;
  games: number;
  wins: Rate;
  /** The teams these games were for, with games for each, most games first. Their games add up to `games`. */
  teams: { team: string; games: number }[];
}

export function filterGames(store: Store, w: Window): StoreGame[] {
  const eventOf = new Map(store.series.map((s) => [s.id, s.event]));
  return store.games.filter((g) => {
    if (w.events?.length && !w.events.includes(eventOf.get(g.seriesId) ?? "")) return false;
    if (w.patches?.length && !w.patches.includes(g.patch ?? "")) return false;
    const day = (g.startedAt ?? "").slice(0, 10);
    if (w.from && day < w.from) return false;
    if (w.to && day > w.to) return false;
    return true;
  });
}

function ranked(counts: Map<string, number>, total: number): ChampionRate[] {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([champion, count]) => ({ champion, rate: rate(count, total) }));
}

function positionOf(g: StoreGame, team: string): Drafter | null {
  if (g.blue !== team && g.red !== team) return null;
  return g.firstDrafter === team ? "first" : "second";
}

/** Champions among the team's first three bans when drafting in `position`, out of its games in that position. */
export function banPriority(games: StoreGame[], team: string, position: Drafter): ChampionRate[] {
  const onSide = games.filter((g) => positionOf(g, team) === position);
  const counts = new Map<string, number>();
  for (const g of onSide) {
    const firstThree = g.draft.filter((a) => a.type === "ban" && a.team === team).slice(0, 3);
    for (const a of new Set(firstThree.map((x) => x.champion))) counts.set(a, (counts.get(a) ?? 0) + 1);
  }
  return ranked(counts, onSide.length);
}

/** The first pick of the draft (the first action of type "pick", wherever GRID's order puts it), counted when the
 * team made it, out of the games where the team drafted first. */
export function firstPicks(games: StoreGame[], team: string): ChampionRate[] {
  const first = games.filter((g) => g.firstDrafter === team);
  const counts = new Map<string, number>();
  for (const g of first) {
    const pick = g.draft.find((a) => a.type === "pick");
    if (pick && pick.team === team) counts.set(pick.champion, (counts.get(pick.champion) ?? 0) + 1);
  }
  return ranked(counts, first.length);
}

function playerGames(games: StoreGame[], player: string): { game: StoreGame; team: string; champion: string }[] {
  const out = [];
  for (const game of games) {
    for (const [team, roster] of Object.entries(game.rosters)) {
      const entry = roster.find((e) => e.player === player);
      if (entry) out.push({ game, team, champion: entry.champion });
    }
  }
  return out;
}

/** Every champion the player played in these games, for any team, most played first. */
export function playerPool(games: StoreGame[], player: string): PoolEntry[] {
  const by = new Map<string, { games: number; wins: number; teams: Map<string, number> }>();
  for (const { game, team, champion } of playerGames(games, player)) {
    const e = by.get(champion) ?? { games: 0, wins: 0, teams: new Map<string, number>() };
    e.games += 1;
    if (game.winner === team) e.wins += 1;
    e.teams.set(team, (e.teams.get(team) ?? 0) + 1);
    by.set(champion, e);
  }
  return [...by.entries()]
    .sort((a, b) => b[1].games - a[1].games || a[0].localeCompare(b[0]))
    .map(([champion, e]) => ({
      champion, games: e.games, wins: rate(e.wins, e.games),
      teams: [...e.teams.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([team, n]) => ({ team, games: n })),
    }));
}

/** For each champion the player played: how many times in game 1, game 2, ... of a series. */
export function fearlessDepth(games: StoreGame[], player: string): { champion: string; byGameNumber: Record<number, number> }[] {
  const by = new Map<string, Record<number, number>>();
  for (const { game, champion } of playerGames(games, player)) {
    const rec = by.get(champion) ?? {};
    rec[game.number] = (rec[game.number] ?? 0) + 1;
    by.set(champion, rec);
  }
  return [...by.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([champion, byGameNumber]) => ({ champion, byGameNumber }));
}

/** Champions the player played in game 3 or later of a series. */
export function latePicks(games: StoreGame[], player: string): { champion: string; games: number }[] {
  const counts = new Map<string, number>();
  for (const { game, champion } of playerGames(games, player)) {
    if (game.number >= 3) counts.set(champion, (counts.get(champion) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([champion, n]) => ({ champion, games: n }));
}

/** The pool without champions burned so far in this series. */
export function remainingPool(pool: PoolEntry[], burned: Map<string, Burn>): PoolEntry[] {
  return pool.filter((p) => !burned.has(championKey(p.champion)));
}

/** The five players of the team's most recent game in the store. */
export function latestLineup(store: Store, team: string): string[] {
  const games = store.games
    .filter((g) => g.rosters[team])
    .sort((a, b) => (a.startedAt ?? "").localeCompare(b.startedAt ?? "") || a.number - b.number);
  const last = games[games.length - 1];
  return last ? last.rosters[team]!.map((e) => e.player) : [];
}

/** The scouting window for a replayed series: `day` is the day (UTC, as filterGames reads it) of the series'
 * earliest game start, `to` the day before, so a window ending at `to` holds only games played before the series.
 * Games without a start time are skipped; when none has one, the series' scheduled start is used. Null when the
 * store has no such series or no date for it. */
export function windowBeforeSeries(store: Store, seriesId: string): { day: string; to: string } | null {
  const series = store.series.find((s) => s.id === seriesId);
  if (!series) return null;
  const starts = store.games.filter((g) => g.seriesId === seriesId && g.startedAt).map((g) => g.startedAt!.slice(0, 10)).sort();
  const day = starts[0] ?? (series.scheduledStart ? series.scheduledStart.slice(0, 10) : null);
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const before = new Date(`${day}T00:00:00Z`);
  before.setUTCDate(before.getUTCDate() - 1);
  return { day, to: before.toISOString().slice(0, 10) };
}
