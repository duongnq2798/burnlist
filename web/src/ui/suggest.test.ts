// Suggestions of a plan box (ChampionPicker): free champions first, then burned ones with their reason.
import { describe, expect, it } from "vitest";
import { championKey } from "../data/champions";
import type { Burn } from "../rules/types";
import { planSuggestions } from "./suggest";

const champions = ["Ezreal", "Zeri", "Jhin", "Kai'Sa", "Kalista", "Karma", "Kassadin", "Kayle", "Kayn", "Kennen", "Kindred", "Kled"];
const names: Record<string, string> = { "T-ALPHA": "Team Alpha", "T-BRAVO": "Team Bravo" };
const nameOf = (t: string) => names[t] ?? t;
const burn = (champion: string, team: string, gameNumber: number): [string, Burn] => [championKey(champion), { champion, team, gameNumber }];

describe("planSuggestions", () => {
  const burned = new Map([burn("Kalista", "T-ALPHA", 1), burn("Ezreal", "T-BRAVO", 2)]);

  it("lists free champions first, in search order, then burned ones with the reason", () => {
    expect(planSuggestions(champions, "ka", new Set(), burned, nameOf)).toEqual([
      { champion: "Kai'Sa", note: null },
      { champion: "Karma", note: null },
      { champion: "Kassadin", note: null },
      { champion: "Kayle", note: null },
      { champion: "Kayn", note: null },
      { champion: "Kalista", note: "picked by Team Alpha in game 1" },
    ]);
  });

  it("offers a burned champion, with its reason, when the query matches only burned champions", () => {
    expect(planSuggestions(champions, "ezr", new Set(), burned, nameOf)).toEqual([
      { champion: "Ezreal", note: "picked by Team Bravo in game 2" },
    ]);
  });

  it("still leaves out champions already used in the box", () => {
    expect(planSuggestions(champions, "ezr", new Set([championKey("Ezreal")]), burned, nameOf)).toEqual([]);
  });

  it("offers every match without a note when no burned list is given", () => {
    expect(planSuggestions(champions, "ezr", new Set(), undefined, nameOf)).toEqual([{ champion: "Ezreal", note: null }]);
    expect(planSuggestions(champions, "kal", new Set())).toEqual([{ champion: "Kalista", note: null }]);
  });

  it("suggests nothing for an empty query", () => {
    expect(planSuggestions(champions, "  ", new Set(), burned, nameOf)).toEqual([]);
  });
});

describe("planSuggestions with a full champion name", () => {
  const list = ["Anivia", "Kai'Sa", "Kalista", "Sivir", "Vi", "Viego", "Viktor"];

  it("puts a burned champion typed in full first, with its note, before free champions starting the same way", () => {
    const burned = new Map([burn("Vi", "T-ALPHA", 1)]);
    expect(planSuggestions(list, "vi", new Set(), burned, nameOf)).toEqual([
      { champion: "Vi", note: "picked by Team Alpha in game 1" },
      { champion: "Viego", note: null },
      { champion: "Viktor", note: null },
      { champion: "Anivia", note: null },
      { champion: "Sivir", note: null },
    ]);
  });

  it("keeps a free champion typed in full first", () => {
    const burned = new Map([burn("Viego", "T-ALPHA", 1)]);
    expect(planSuggestions(list, "Vi", new Set(), burned, nameOf).map((s) => s.champion)).toEqual(["Vi", "Viktor", "Anivia", "Sivir", "Viego"]);
  });

  it("matches a full name in another case or without its apostrophe", () => {
    const burned = new Map([burn("Kai'Sa", "T-BRAVO", 2)]);
    expect(planSuggestions(list, "KAISA", new Set(), burned, nameOf)[0]).toEqual({ champion: "Kai'Sa", note: "picked by Team Bravo in game 2" });
  });

  it("still leaves out a champion typed in full that is already in the box", () => {
    const burned = new Map([burn("Vi", "T-ALPHA", 1)]);
    expect(planSuggestions(list, "vi", new Set([championKey("Vi")]), burned, nameOf).map((s) => s.champion)).toEqual(["Viego", "Viktor", "Anivia", "Sivir"]);
  });
});
