import { describe, expect, it } from "vitest";
import { newSeries } from "../plan/model";
import type { PlayedGame } from "../rules/types";
import { gameLinks } from "./gameLinks";

const series = (format: 1 | 3 | 5) => newSeries({ name: "Alpha Test" }, { name: "Bravo Test" }, { fearless: "hard", resetOnFinalGame: false, format });
const played = (number: number, source: PlayedGame["source"] = "manual"): PlayedGame =>
  ({ number, first: "Alpha Test", second: "Bravo Test", blue: "Alpha Test", actions: Array(20).fill(null), source });

describe("gameLinks", () => {
  it("lists every game of a Bo5, none played yet", () => {
    expect(gameLinks(series(5))).toEqual([1, 2, 3, 4, 5].map((n) => ({ gameNumber: n, label: `Game ${n}` })));
  });

  it("says which games are played, entered or replayed", () => {
    const p = { ...series(5), played: [played(1), played(2, "replay")] };
    expect(gameLinks(p).map((l) => l.label)).toEqual(["Game 1, played", "Game 2, played", "Game 3", "Game 4", "Game 5"]);
  });

  it("lists nothing for a Bo1 or a Bo3, whose games all fit in one row", () => {
    expect(gameLinks(series(1))).toEqual([]);
    expect(gameLinks(series(3))).toEqual([]);
  });
});
