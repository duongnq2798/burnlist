import { describe, expect, it } from "vitest";
import { newSeries } from "../plan/model";
import { clearPlayed, restorePlayed } from "../plan/model";
import type { PlayedGame } from "../rules/types";
import { addCleared, clearedListNotice, removeCleared } from "./clearedGames";

const game = (number: number, pick: string): PlayedGame => ({
  number, first: "Alpha Test", second: "Bravo Test", blue: "Alpha Test", source: "manual",
  actions: Array.from({ length: 20 }, (_, i) => (i === 6 ? pick : `Ban${i}-${number}`)),
});
const plan = () => ({ ...newSeries({ name: "Alpha Test" }, { name: "Bravo Test" }, { fearless: "soft", resetOnFinalGame: false, format: 3 }), played: [game(1, "Ahri"), game(2, "Jinx")] });
const nums = (p: { played: PlayedGame[] }) => p.played.map((g) => g.number);

describe("the list of cleared games", () => {
  it("after one clear, names that game and offers Undo", () => {
    const p = plan();
    const r = clearPlayed(p, 2);
    const list = addCleared([], r.cleared!);
    expect(list).toEqual([p.played[1]]);
    expect(clearedListNotice(list, nums(r.plan), null)).toEqual({ text: "Game 2's draft was cleared.", undo: [{ gameNumber: 2, label: "Undo" }] });
  });

  it("after two clears, keeps both and offers each back, whichever is restored first", () => {
    for (const order of [[2, 1], [1, 2]]) {
      const p = plan();
      let current = p;
      let list: PlayedGame[] = [];
      for (const n of [2, 1]) {
        const r = clearPlayed(current, n);
        current = r.plan;
        list = addCleared(list, r.cleared!);
      }
      expect(list.map((g) => g.number)).toEqual([1, 2]);
      expect(clearedListNotice(list, nums(current), null)).toEqual({
        text: "The drafts of games 1 and 2 were cleared.",
        undo: [{ gameNumber: 1, label: "Bring back game 1" }, { gameNumber: 2, label: "Bring back game 2" }],
      });
      const [first, second] = order as [number, number];
      current = restorePlayed(current, list.find((g) => g.number === first)!)!;
      list = removeCleared(list, first);
      expect(clearedListNotice(list, nums(current), first)).toEqual({
        text: `Game ${first}'s draft is back. Game ${second}'s draft was cleared.`,
        undo: [{ gameNumber: second, label: "Undo" }],
      });
      current = restorePlayed(current, list[0]!)!;
      list = removeCleared(list, second);
      expect(list).toEqual([]);
      expect(current.played).toEqual(p.played);
    }
  });

  it("keeps only the latest draft when the same game is cleared twice", () => {
    const first = game(2, "Jinx");
    const second = game(2, "Syndra");
    expect(addCleared([first], second)).toEqual([second]);
  });

  it("stops offering a game back once a new draft is entered for it, and keeps offering the others", () => {
    const list = [game(1, "Ahri"), game(2, "Jinx")];
    expect(clearedListNotice(list, [2], null)).toEqual({
      text: "Game 1's draft was cleared. Game 2's draft was cleared. A new draft has been entered for game 2 since, so Undo is no longer offered.",
      undo: [{ gameNumber: 1, label: "Undo" }],
    });
  });

  it("lists three cleared games in words", () => {
    const list = [game(1, "Ahri"), game(2, "Jinx"), game(3, "Rell")];
    expect(clearedListNotice(list, [], null).text).toBe("The drafts of games 1, 2 and 3 were cleared.");
  });
});
