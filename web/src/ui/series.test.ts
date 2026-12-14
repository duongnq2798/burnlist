import { describe, expect, it } from "vitest";
import { A, B, fixtureStore as store } from "../stats/fixture";
import { isSeriesPlan } from "../plan/storage";
import { formatFromStore, picksByTeam, playedFromStore, seriesFromStore } from "./series";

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
