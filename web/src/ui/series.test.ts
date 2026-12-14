import { describe, expect, it } from "vitest";
import type { Store, StoreGame } from "../data/store";
import { STANDARD_ORDER, teamAt } from "../rules/draftOrder";
import { seriesProblems } from "../rules/engine";
import type { PlayedGame } from "../rules/types";
import { A, B, fixtureStore as store } from "../stats/fixture";
import { isSeriesPlan } from "../plan/storage";
import { formatFromStore, ourLineup, picksByTeam, playedFromStore, seriesFromStore } from "./series";

describe("formatFromStore", () => {
  it("reads best-of-N and falls back on the game count", () => {
    expect(formatFromStore("best-of-5", 3)).toBe(5);
    expect(formatFromStore("best-of-1", 1)).toBe(1);
    expect(formatFromStore("best-of-2", 2)).toBe(3);
    expect(formatFromStore(null, 1)).toBe(1);
    expect(formatFromStore(null, 2)).toBe(3);
    expect(formatFromStore(null, 4)).toBe(5);
  });
});

describe("playedFromStore", () => {
  it("keeps the draft order, the first drafter and the side", () => {
    const g4 = store.games.find((g) => g.id === "G-4")!;
    const p = playedFromStore(g4);
    expect(p).toMatchObject({ number: 1, first: A, second: "T-CHARLIE", blue: "T-CHARLIE", source: "replay" });
    expect(p.actions).toHaveLength(20);
    expect(p.actions[6]).toBe("K'Sante");
  });
});

/** A copy of a fixture game with the GRID draft actions at i and j swapped, as two real games have. */
function swapped(id: string, i: number, j: number, newId = `${id}-swap`): StoreGame {
  const g = store.games.find((x) => x.id === id)!;
  const draft = g.draft.map((a) => ({ ...a }));
  [draft[i], draft[j]] = [draft[j]!, draft[i]!];
  return { ...g, id: newId, draft };
}

/** Each team's picks, read through the standard order (teamAt), sorted. */
function picksOf(p: PlayedGame, team: string): string[] {
  return p.actions.filter((c, i): c is string => !!c && STANDARD_ORDER[i]!.type === "pick" && teamAt(p, i) === team).sort();
}

describe("playedFromStore puts each action in its standard slot", () => {
  it("leaves a game in standard order exactly as the GRID sequence", () => {
    for (const g of store.games) expect(playedFromStore(g).actions).toEqual(g.draft.map((a) => a.champion || null));
  });

  it("puts the pick in slot 11 and the ban in slot 12 when the second drafter banned before its last early pick", () => {
    const g = swapped("G-1", 11, 12);
    expect(g.draft[11]).toMatchObject({ type: "ban", team: B, champion: "Sona" });
    expect(g.draft[12]).toMatchObject({ type: "pick", team: B, champion: "Syndra" });
    const p = playedFromStore(g);
    expect(p.actions[11]).toBe("Syndra");
    expect(p.actions[12]).toBe("Sona");
    expect(p.actions).toEqual(playedFromStore(store.games[0]!).actions);
  });

  it("gives each ban to its own team when the first two bans are the other way round", () => {
    const g = swapped("G-1", 0, 1);
    expect(g.draft[0]).toMatchObject({ team: B, champion: "Jhin" });
    const p = playedFromStore(g);
    expect(p.actions[0]).toBe("Azir");
    expect(teamAt(p, 0)).toBe(A);
    expect(p.actions[1]).toBe("Jhin");
    expect(teamAt(p, 1)).toBe(B);
  });

  it("keeps a ban recorded without a champion empty, in its slot", () => {
    const g = swapped("G-1", 0, 1);
    g.draft[0] = { ...g.draft[0]!, champion: "" };
    const p = playedFromStore(g);
    expect(p.actions[1]).toBeNull();
    expect(p.actions[0]).toBe("Azir");
  });

  it("gives each team the picks of its roster, for every fixture game and both swaps", () => {
    for (const g of [...store.games, swapped("G-1", 11, 12), swapped("G-1", 0, 1), swapped("G-4", 11, 12)]) {
      const p = playedFromStore(g);
      for (const [team, roster] of Object.entries(g.rosters)) expect(picksOf(p, team)).toEqual(roster.map((e) => e.champion).sort());
    }
  });

  it("keeps the sequence order, losing no champion, when a team's actions do not fit the standard slots", () => {
    const g = swapped("G-1", 11, 12);
    g.draft[11] = { ...g.draft[11]!, type: "pick" }; // Bravo now has six picks and four bans
    const p = playedFromStore(g);
    expect(p.actions).toEqual(g.draft.map((a) => a.champion));
  });

  it("finds no problem in game 3 for a champion banned, not picked, in a swapped game 2", () => {
    // In G-2 Alpha drafts second: its third pick (slot 11) is Azir and its fourth ban (slot 12) is Taric.
    const g2 = swapped("G-2", 11, 12, "G-2");
    expect(g2.draft[11]).toMatchObject({ type: "ban", team: A, champion: "Taric" });
    expect(g2.draft[12]).toMatchObject({ type: "pick", team: A, champion: "Azir" });
    const g3 = store.games.find((g) => g.id === "G-3")!;
    const draft3 = g3.draft.map((a) => ({ ...a }));
    // Game 3: Alpha picks Taric instead of Rell, and bans Zed instead of Azir (Azir was picked in game 2, so
    // banning it again would be a problem of its own).
    const rell = draft3.findIndex((a) => a.champion === "Rell" && a.type === "pick");
    draft3[rell] = { ...draft3[rell]!, champion: "Taric" };
    const azir = draft3.findIndex((a) => a.champion === "Azir");
    draft3[azir] = { ...draft3[azir]!, champion: "Zed" };
    const s: Store = { ...store, games: store.games.map((g) => (g.id === "G-2" ? g2 : g.id === "G-3" ? { ...g3, draft: draft3 } : g)) };
    const { plan, queue } = seriesFromStore(s, "S-1", A);
    const problems = seriesProblems(plan.rules, queue);
    expect(problems.get(3)).toBeUndefined();
    const ours = picksByTeam(queue).get(A)!.filter((p) => p.gameNumber === 2).map((p) => p.champion);
    expect(ours).toContain("Azir");
    expect(ours).not.toContain("Taric");
  });
});

describe("seriesFromStore", () => {
  it("builds a hard Fearless series with the store's games queued, nothing played yet", () => {
    const { plan, queue } = seriesFromStore(store, "S-1", A);
    expect(plan.us).toEqual({ id: A, name: "Team Alpha" });
    expect(plan.them).toEqual({ id: B, name: "Team Bravo" });
    expect(plan.rules).toEqual({ fearless: "hard", resetOnFinalGame: false, format: 3 });
    expect(plan.played).toEqual([]);
    expect(plan.opponentLineup).toEqual(["P-B1", "P-B2", "P-B3", "P-B4", "P-B5"]);
    expect(queue.map((g) => g.number)).toEqual([1, 2, 3]);
    expect(queue[1]!.source).toBe("replay");
  });

  it("records which series is replayed, for the scouting window", () => {
    expect(seriesFromStore(store, "S-1", A).plan.replayOf).toBe("S-1");
  });

  it("puts each game's side and first drafter in that game's column when game numbers have gaps", () => {
    const gapped = { ...store, games: store.games.filter((g) => g.id !== "G-1") };
    const { plan, queue } = seriesFromStore(gapped, "S-1", A);
    expect(queue.map((g) => g.number)).toEqual([2, 3]);
    expect(plan.ourSides).toEqual(["blue", "red", "blue"]);
    expect(plan.weDraftFirst).toEqual([true, false, true]);
  });

  it("makes a plan that passes the saved-plan check, with every replayed game played", () => {
    const { plan, queue } = seriesFromStore(store, "S-1", A);
    expect(isSeriesPlan({ ...plan, played: queue })).toBe(true);
  });
});

describe("picksByTeam", () => {
  it("lists each team's picks by game, in game order", () => {
    const { queue } = seriesFromStore(store, "S-1", A);
    const picks = picksByTeam(queue.slice(0, 2));
    expect(picks.get(A)!.map((p) => [p.champion, p.gameNumber]).slice(0, 2)).toEqual([["K'Sante", 1], ["Sejuani", 1]]);
    expect(picks.get(B)!.filter((p) => p.gameNumber === 2).map((p) => p.champion)).toEqual(["Rumble", "Vi", "Taliyah", "Xayah", "Alistar"]);
  });
});

describe("ourLineup", () => {
  const latestAlpha = ["P-A6", "P-A2", "P-A3", "P-A4", "P-A5"]; // Alpha's roster in its latest game, G-4 of S-2

  it("in a replay, is the roster our team fielded in the series' first game, not its latest roster", () => {
    const { plan } = seriesFromStore(store, "S-1", A);
    expect(ourLineup(store, plan)).toEqual(["P-A1", "P-A2", "P-A3", "P-A4", "P-A5"]);
    // The opponent's lineup comes from the same game.
    expect(plan.opponentLineup).toEqual(["P-B1", "P-B2", "P-B3", "P-B4", "P-B5"]);
  });

  it("outside a replay, is the team's latest roster in the store", () => {
    const { plan } = seriesFromStore(store, "S-1", A);
    const { replayOf: _, ...notReplay } = plan;
    expect(ourLineup(store, notReplay)).toEqual(latestAlpha);
  });

  it("falls back to the latest roster when the series' first game holds no roster for our team", () => {
    const noRoster: Store = {
      ...store,
      games: store.games.map((g) => (g.seriesId === "S-1" && g.number === 1 ? { ...g, rosters: { [B]: g.rosters[B]! } } : g)),
    };
    const { plan } = seriesFromStore(noRoster, "S-1", A);
    expect(ourLineup(noRoster, plan)).toEqual(latestAlpha);
  });

  it("is empty for a team not in the store", () => {
    const { plan } = seriesFromStore(store, "S-1", A);
    expect(ourLineup(store, { ...plan, us: { name: "Typed Test" } })).toEqual([]);
  });
});
