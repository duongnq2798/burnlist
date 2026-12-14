import { describe, expect, it } from "vitest";
import { unavailable } from "../rules/engine";
import { A, B, C, fixtureStore as store } from "./fixture";
import type { Store } from "../data/store";
import { banPriority, fearlessDepth, filterGames, firstPicks, latePicks, latestLineup, playerPool, remainingPool, windowBeforeSeries } from "./scouting";

const all = store.games;

describe("filterGames", () => {
  it("filters by event, patch and dates", () => {
    expect(filterGames(store, { events: ["Made-up League Summer"] }).map((g) => g.id)).toEqual(["G-5"]);
    expect(filterGames(store, { patches: ["15.2"] }).map((g) => g.id)).toEqual(["G-4", "G-5"]);
    expect(filterGames(store, { from: "2030-01-02", to: "2030-01-31" }).map((g) => g.id)).toEqual(["G-4"]);
    expect(filterGames(store, {}).length).toBe(5);
  });
});

describe("banPriority", () => {
  it("counts the team's first three bans by drafting position, out of games in that position", () => {
    const first = banPriority(all, A, "first");
    expect(first[0]).toMatchObject({ champion: "Azir", rate: { count: 2, total: 3, small: true } });
    expect(first.find((b) => b.champion === "Jhin")?.rate.count).toBe(1); // G-4: red side, drafting first
    // Lulu is Alpha's fifth ban, not one of the first three.
    expect(first.find((b) => b.champion === "Lulu")).toBeUndefined();
    const second = banPriority(all, A, "second");
    expect(second.map((b) => [b.champion, b.rate.count, b.rate.total])).toEqual([
      ["Ashe", 1, 1], ["Corki", 1, 1], ["Draven", 1, 1],
    ]);
  });

  it("returns nothing for a team with no games", () => {
    expect(banPriority(all, "T-NOBODY", "first")).toEqual([]);
  });
});

describe("firstPicks", () => {
  it("uses the draft's first pick in games the team drafted first, whatever the side", () => {
    expect(firstPicks(all, A)).toEqual([
      { champion: "K'Sante", rate: expect.objectContaining({ count: 2, total: 3 }) },
      { champion: "Renekton", rate: expect.objectContaining({ count: 1, total: 3 }) },
    ]);
    expect(firstPicks(all, B).map((p) => p.champion)).toEqual(["Rumble"]);
  });

  it("takes the draft's first pick by type, not index 6, when the GRID order moves it", () => {
    const g1 = store.games.find((g) => g.id === "G-1")!;
    const moved = (i: number, j: number) => {
      const draft = g1.draft.map((a) => ({ ...a }));
      [draft[i], draft[j]] = [draft[j]!, draft[i]!];
      return { ...g1, id: `G-1-${i}-${j}`, draft };
    };
    // Bravo's last early ban after Alpha's first pick: index 6 is a ban, the first pick is at 5.
    const late = moved(5, 6);
    expect(late.draft[6]).toMatchObject({ type: "ban", team: B });
    expect(firstPicks([late], A)).toEqual([{ champion: "K'Sante", rate: expect.objectContaining({ count: 1, total: 1 }) }]);
  });
});

describe("playerPool", () => {
  it("counts a player's games across teams, with wins", () => {
    const pool = playerPool(all, "P-A1");
    expect(pool[0]).toMatchObject({ champion: "K'Sante", games: 2, teams: [{ team: A, games: 1 }, { team: C, games: 1 }] });
    expect(pool[0]!.wins).toMatchObject({ count: 1, total: 2 });
    expect(pool.map((p) => p.champion).sort()).toEqual(["Camille", "Gnar", "K'Sante", "Renekton"]);
  });

  it("counts games per team, most games first, and keeps the total", () => {
    const pool = playerPool(all, "P-A2");
    // P-A2 played Sejuani (G-1), Lee Sin (G-2), Viego (G-3) and Maokai (G-4), all for Alpha.
    expect(pool.find((p) => p.champion === "Maokai")).toMatchObject({ games: 1, teams: [{ team: A, games: 1 }] });
    for (const p of playerPool(all, "P-A1")) expect(p.teams.reduce((n, t) => n + t.games, 0)).toBe(p.games);
  });

  it("is empty for an unknown player", () => {
    expect(playerPool(all, "P-NOBODY")).toEqual([]);
  });
});

describe("fearlessDepth and latePicks", () => {
  it("records the game number each champion was played in", () => {
    const depth = fearlessDepth(all, "P-A1");
    expect(depth.find((d) => d.champion === "K'Sante")?.byGameNumber).toEqual({ 1: 2 });
    expect(depth.find((d) => d.champion === "Renekton")?.byGameNumber).toEqual({ 3: 1 });
    expect(latePicks(all, "P-A1")).toEqual([{ champion: "Renekton", games: 1 }]);
  });
});

describe("remainingPool", () => {
  it("drops champions burned in this series", () => {
    const played = [{ number: 1, first: A, second: B, blue: A, actions: all[0]!.draft.map((d) => d.champion), source: "replay" as const }];
    const burned = unavailable({ fearless: "hard", resetOnFinalGame: false, format: 3 }, played, B, 2);
    expect(remainingPool(playerPool(all, "P-A1"), burned).map((p) => p.champion).sort()).toEqual(["Camille", "Gnar", "Renekton"]);
  });
});

describe("latestLineup", () => {
  it("is the five players of the team's most recent game", () => {
    expect(latestLineup(store, A)).toEqual(["P-A6", "P-A2", "P-A3", "P-A4", "P-A5"]);
    expect(latestLineup(store, "T-NOBODY")).toEqual([]);
  });
});

describe("windowBeforeSeries", () => {
  const ofTeam = (s: Store, team: string, to: string) => filterGames(s, { to }).filter((g) => g.blue === team || g.red === team);

  it("ends the day before the series, so only the team's earlier games count", () => {
    const w = windowBeforeSeries(store, "S-2");
    expect(w).toEqual({ day: "2030-01-08", to: "2030-01-07" });
    expect(ofTeam(store, A, w!.to).map((g) => g.id)).toEqual(["G-1", "G-2", "G-3"]);
    expect(ofTeam(store, C, w!.to)).toEqual([]);
  });

  it("leaves no games for the first series of the store", () => {
    const w = windowBeforeSeries(store, "S-1");
    expect(w).toEqual({ day: "2030-01-01", to: "2029-12-31" });
    expect(ofTeam(store, A, w!.to)).toEqual([]);
  });

  it("takes the earliest day when the series' games start on different days", () => {
    const s: Store = { ...store, games: store.games.map((g) => (g.id === "G-3" ? { ...g, startedAt: "2029-12-30T23:30:00Z" } : g)) };
    expect(windowBeforeSeries(s, "S-1")).toEqual({ day: "2029-12-30", to: "2029-12-29" });
  });

  it("skips a game with no start time, and falls back on the scheduled start when none has one", () => {
    const one: Store = { ...store, games: store.games.map((g) => (g.id === "G-1" ? { ...g, startedAt: null } : g)) };
    expect(windowBeforeSeries(one, "S-1")).toEqual({ day: "2030-01-01", to: "2029-12-31" });
    const none: Store = {
      ...store,
      series: store.series.map((x) => (x.id === "S-3" ? { ...x, scheduledStart: "2030-03-01T09:00:00Z" } : x)),
      games: store.games.map((g) => (g.seriesId === "S-3" ? { ...g, startedAt: null } : g)),
    };
    expect(windowBeforeSeries(none, "S-3")).toEqual({ day: "2030-03-01", to: "2030-02-28" });
    const nothing: Store = { ...none, series: none.series.map((x) => (x.id === "S-3" ? { ...x, scheduledStart: "" } : x)) };
    expect(windowBeforeSeries(nothing, "S-3")).toBeNull();
  });

  it("is null for a series the store does not have", () => {
    expect(windowBeforeSeries(store, "S-404")).toBeNull();
  });
});
