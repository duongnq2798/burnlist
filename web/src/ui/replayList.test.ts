import { describe, expect, it } from "vitest";
import type { Store } from "../data/store";
import { A, B, C, fixtureStore, makeGame } from "../stats/fixture";
import { REPLAY_LIMIT, replayListNote, replayRows } from "./replayList";

const picks = (p: string): [string, string][] => ["Ahri", "Azir", "Vi", "Jinx", "Rell"].map((c, i) => [`${p}${i + 1}`, c]);

/** `n` two-game series of Alpha vs Bravo, series i on day i of 2030 (so higher i is newer), plus one one-game series
 * of Alpha vs Charlie, which the list never shows. */
function storeWith(n: number): Store {
  const day = (i: number) => new Date(Date.UTC(2030, 0, 1 + i)).toISOString();
  const series = Array.from({ length: n }, (_, i) => ({ id: `S-${i}`, event: i % 2 ? "Made-up Cup" : "Made-up League", stage: "Groups", scheduledStart: day(i), format: "best-of-3" }));
  const games = series.flatMap((s, i) => [1, 2].map((g) => makeGame(`G-${i}-${g}`, s.id, g, A, B, A, [], [], picks("P-A"), picks("P-B"), "15.1", day(i))));
  series.push({ id: "S-one", event: "Made-up League", stage: "Groups", scheduledStart: day(n + 1), format: "best-of-1" });
  games.push(makeGame("G-one", "S-one", 1, A, C, A, [], [], picks("P-A"), picks("P-C"), "15.1", day(n + 1)));
  return { ...fixtureStore, series, games };
}

describe("replayRows", () => {
  it("cuts the list at the limit, newest first, and counts every match", () => {
    const r = replayRows(storeWith(45), "alpha", REPLAY_LIMIT);
    expect(REPLAY_LIMIT).toBe(40);
    expect(r.matched).toBe(45);
    expect(r.rows).toHaveLength(40);
    expect(r.rows[0]!.seriesId).toBe("S-44");
    expect(r.rows[39]!.seriesId).toBe("S-5");
  });

  it("shows every match when they are exactly at the limit, or below it", () => {
    expect(replayRows(storeWith(40), "bravo", REPLAY_LIMIT)).toMatchObject({ matched: 40 });
    expect(replayRows(storeWith(40), "bravo", REPLAY_LIMIT).rows).toHaveLength(40);
    const below = replayRows(storeWith(7), "bravo", REPLAY_LIMIT);
    expect(below.matched).toBe(7);
    expect(below.rows.map((x) => x.seriesId)).toEqual(["S-6", "S-5", "S-4", "S-3", "S-2", "S-1", "S-0"]);
  });

  it("matches every series of two or more games when the filter is empty or blank", () => {
    for (const q of ["", "   "]) {
      const r = replayRows(storeWith(45), q, REPLAY_LIMIT);
      expect(r.matched).toBe(45);
      expect(r.rows).toHaveLength(40);
    }
  });

  it("filters by event as well as team, ignoring case, and shows all with no limit", () => {
    const r = replayRows(storeWith(45), "MADE-UP CUP", null);
    expect(r.matched).toBe(22);
    expect(r.rows).toHaveLength(22);
    expect(r.rows.every((x) => x.event === "Made-up Cup")).toBe(true);
  });

  it("gives each row's date, event, game count and teams", () => {
    expect(replayRows(storeWith(1), "", REPLAY_LIMIT).rows).toEqual([
      { seriesId: "S-0", date: "2030-01-01", event: "Made-up League", games: 2, a: A, b: B },
    ]);
  });
});

describe("replayListNote", () => {
  it("says how many match and are shown, and how to narrow, when the list is cut", () => {
    expect(replayListNote(45, 40)).toBe("45 series match; the newest 40 are shown. Type a team or event to narrow the list.");
  });

  it("says nothing when every match is shown", () => {
    expect(replayListNote(40, 40)).toBeNull();
    expect(replayListNote(0, 0)).toBeNull();
  });
});
