import { describe, expect, it } from "vitest";
import { STANDARD_ORDER } from "./draftOrder";
import { clearsFinalGame, planConflicts, seriesProblems, unavailable, validateDraft } from "./engine";
import { championKey } from "./key";
import type { GamePlan, PlayedGame, RuleSet } from "./types";

const A = "T-ALPHA";
const B = "T-BRAVO";
const hard: RuleSet = { fearless: "hard", resetOnFinalGame: false, format: 3 };

/** 20 actions: bans are "ban<n>-<game>" placeholders, picks come from the lists (first drafter, second drafter). */
function played(number: number, first: string, second: string, firstPicks: string[], secondPicks: string[], source: PlayedGame["source"] = "manual"): PlayedGame {
  const f = [...firstPicks];
  const r = [...secondPicks];
  const actions: (string | null)[] = STANDARD_ORDER.map((slot, i) => {
    if (slot.type === "ban") return `Ban${i}-${number}`;
    return (slot.drafter === "first" ? f.shift() : r.shift()) ?? null;
  });
  // A draft in progress: nothing after the last filled pick (phase-1 bans always present).
  const lastPick = actions.reduce<number>((last, c, i) => (c && STANDARD_ORDER[i]!.type === "pick" ? i : last), 5);
  return { number, first, second, blue: first, actions: actions.map((c, i) => (i <= lastPick ? c : null)), source };
}

const g1 = played(1, A, B, ["Azir", "Vi", "Rell", "Varus", "Gnar"], ["Orianna", "Sejuani", "Jhin", "Leona", "Jayce"]);

function emptyPlan(gameNumber: number, over: Partial<GamePlan> = {}): GamePlan {
  const role = () => ({ main: null, backups: [] });
  return {
    gameNumber,
    bans: [],
    picks: { top: role(), jungle: role(), mid: role(), bot: role(), support: role() },
    expectedOpponent: [],
    notes: "",
    ...over,
  };
}

describe("draft order", () => {
  it("is the standard tournament order", () => {
    const code = STANDARD_ORDER.map((s) => s.drafter[0]!.toUpperCase() + s.type[0]).join(" ");
    expect(code).toBe("Fb Sb Fb Sb Fb Sb Fp Sp Sp Fp Fp Sp Sb Fb Sb Fb Sp Fp Fp Sp");
  });
});

describe("unavailable", () => {
  it("hard fearless burns both teams' picks, not bans", () => {
    const burned = unavailable(hard, [g1], A, 2);
    expect(burned.size).toBe(10);
    expect(burned.get(championKey("Orianna"))).toEqual({ champion: "Orianna", team: B, gameNumber: 1 });
    expect(burned.has(championKey("Ban0-1"))).toBe(false);
  });

  it("soft fearless burns only own picks", () => {
    const burned = unavailable({ ...hard, fearless: "soft" }, [g1], A, 2);
    expect([...burned.values()].map((b) => b.champion).sort()).toEqual(["Azir", "Gnar", "Rell", "Varus", "Vi"]);
  });

  it("off burns nothing", () => {
    expect(unavailable({ ...hard, fearless: "off" }, [g1], A, 2).size).toBe(0);
  });

  it("only counts games before the one asked about", () => {
    expect(unavailable(hard, [g1], A, 1).size).toBe(0);
  });

  it("resetOnFinalGame clears in game 3 of Bo3 and game 5 of Bo5 only", () => {
    const g2 = played(2, B, A, ["Ahri", "Lee Sin", "Bard", "Ezreal", "Aatrox"], ["Syndra", "Skarner", "Kalista", "Rakan", "Rumble"]);
    const reset3: RuleSet = { ...hard, resetOnFinalGame: true };
    expect(unavailable(reset3, [g1, g2], A, 3).size).toBe(0);
    expect(unavailable(reset3, [g1], A, 2).size).toBe(10);
    const reset5: RuleSet = { ...hard, resetOnFinalGame: true, format: 5 };
    expect(unavailable(reset5, [g1, g2], A, 3).size).toBe(20);
    expect(unavailable(reset5, [g1, g2], A, 5).size).toBe(0);
  });

  it("follows the drafting order, not the side", () => {
    const g = played(1, B, A, ["Azir"], []);
    g.blue = A; // B is on red side but drafted first
    expect(unavailable(hard, [g], A, 2).get(championKey("Azir"))?.team).toBe(B);
  });

  it("matches champions whatever their spelling", () => {
    expect(unavailable(hard, [played(1, A, B, ["K'Sante"], [])], B, 2).has(championKey("ksante"))).toBe(true);
  });
});

describe("validateDraft", () => {
  it("flags a duplicate in one game", () => {
    const g = played(1, A, B, ["Azir"], ["Azir"]);
    const problems = validateDraft(hard, [], g);
    expect(problems).toEqual([{ index: 7, kind: "duplicate", message: "Azir is already picked in this game" }]);
  });

  it("flags a burned champion as unavailable with the reason", () => {
    const g2 = played(2, B, A, ["Azir"], []);
    expect(validateDraft(hard, [g1], g2)).toEqual([
      { index: 6, kind: "unavailable", message: "Azir was picked by T-ALPHA in game 1" },
    ]);
  });

  it("flags a burned champion used as a ban", () => {
    const g2 = played(2, B, A, [], []);
    g2.actions[0] = "Orianna";
    expect(validateDraft(hard, [g1], g2)[0]).toMatchObject({ index: 0, kind: "unavailable" });
  });

  it("uses team names when given", () => {
    const g2 = played(2, B, A, ["Azir"], []);
    const names: Record<string, string> = { [A]: "Alpha" };
    expect(validateDraft(hard, [g1], g2, (t) => names[t] ?? t)[0]!.message).toBe("Azir was picked by Alpha in game 1");
  });

  it("allows an empty ban slot but flags a pick gap", () => {
    const g = played(1, A, B, ["Azir"], ["Orianna", "Vi"]);
    g.actions[0] = null; // no ban: fine
    g.actions[6] = null; // blue's first pick empty while later picks are filled
    expect(validateDraft(hard, [], g)).toEqual([
      { index: 6, kind: "gap", message: "pick 1 is empty but later slots are filled" },
    ]);
  });
});

describe("planConflicts", () => {
  it("flags a planned champion that is now burned", () => {
    const plan2 = emptyPlan(2, { bans: ["Jhin"] });
    plan2.picks.mid.main = "Azir";
    const conflicts = planConflicts(hard, [emptyPlan(1), plan2], [g1], A, B);
    expect(conflicts.map((c) => [c.gameNumber, c.champion, c.kind])).toEqual([
      [2, "Jhin", "burned"],
      [2, "Azir", "burned"],
    ]);
    expect(conflicts[1]!.message).toBe("Azir was picked by T-ALPHA in game 1");
  });

  it("flags a champion planned as a main pick in two games", () => {
    const p2 = emptyPlan(2);
    p2.picks.mid.main = "Ahri";
    const p3 = emptyPlan(3);
    p3.picks.mid.main = "Ahri";
    const conflicts = planConflicts(hard, [p2, p3], [], A, B);
    expect(conflicts).toEqual([
      { gameNumber: 3, champion: "Ahri", kind: "planned-twice", message: "you planned Ahri in games 2 and 3" },
    ]);
  });

  it("does not flag planned-twice without fearless", () => {
    const p2 = emptyPlan(2);
    p2.picks.mid.main = "Ahri";
    const p3 = emptyPlan(3);
    p3.picks.mid.main = "Ahri";
    expect(planConflicts({ ...hard, fearless: "off" }, [p2, p3], [], A, B)).toEqual([]);
  });

  it("flags our later plan of a champion the opponent is expected to pick earlier", () => {
    const p1 = emptyPlan(1, { expectedOpponent: ["Azir"] });
    const p2 = emptyPlan(2);
    p2.picks.mid.backups = ["Azir"];
    expect(planConflicts(hard, [p1, p2], [], A, B)).toEqual([
      { gameNumber: 2, champion: "Azir", kind: "if-they-pick", message: "if they pick Azir in game 1, it is gone for game 2" },
    ]);
  });

  it("ignores plans for games already played", () => {
    const p1 = emptyPlan(1);
    p1.picks.mid.main = "Azir";
    expect(planConflicts(hard, [p1], [g1], A, B)).toEqual([]);
  });
});

describe("soft fearless bans", () => {
  const soft: RuleSet = { ...hard, fearless: "soft" };
  // Game 2, A drafts first: slot 0 is A's first ban, slot 1 is B's first ban.
  const ban = (slot: number, champion: string): PlayedGame => {
    const actions: (string | null)[] = Array(20).fill(null);
    actions[slot] = champion;
    return { number: 2, first: A, second: B, blue: A, actions, source: "manual" };
  };

  it("lets a team ban its own burned champion, which the opponent can still pick", () => {
    expect(validateDraft(soft, [g1], ban(0, "Azir"))).toEqual([]);
  });

  it("flags a ban on a champion the opponent has already burned", () => {
    const problems = validateDraft(soft, [g1], ban(1, "Azir"));
    expect(problems).toEqual([{ index: 1, kind: "unavailable", message: "Azir was picked by T-ALPHA in game 1" }]);
  });

  it("plans: our ban of our own burned pick is fine, a ban of their burned pick is not", () => {
    const plans = [emptyPlan(1), emptyPlan(2, { bans: ["Azir", "Orianna"] })];
    const conflicts = planConflicts(soft, plans, [g1], A, B);
    expect(conflicts.map((c) => c.champion)).toEqual(["Orianna"]);
  });
});

describe("seriesProblems", () => {
  // Game 1: Alpha first picks Azir. Game 2 below shares a pick with it or not.
  const g2clean = played(2, B, A, ["Ahri", "Lee Sin", "Nami", "Ezreal", "Rumble"], ["Corki", "Viego", "Braum", "Xayah", "Renekton"]);
  const g2azirB = played(2, B, A, ["Azir", "Lee Sin", "Nami", "Ezreal", "Rumble"], ["Corki", "Viego", "Braum", "Xayah", "Renekton"]);
  const g2azirA = played(2, B, A, ["Ahri", "Lee Sin", "Nami", "Ezreal", "Rumble"], ["Azir", "Viego", "Braum", "Xayah", "Renekton"]);

  it("finds nothing for games entered in order without a shared pick", () => {
    expect(seriesProblems(hard, [g1, g2clean])).toEqual(new Map());
  });

  it("gives entered-in-order games the same problems validateDraft gives today", () => {
    expect(seriesProblems(hard, [g1, g2azirB])).toEqual(new Map([[2, validateDraft(hard, [g1], g2azirB)]]));
  });

  it("puts the problem on game 2 when game 2 was entered before game 1", () => {
    const problems = seriesProblems(hard, [g2azirB, g1], (t) => (t === A ? "Alpha" : t));
    expect([...problems.keys()]).toEqual([2]);
    expect(problems.get(2)).toEqual([{ index: 6, kind: "unavailable", message: "Azir was picked by Alpha in game 1" }]);
  });

  it("clears the problem when game 1 is edited to drop the shared pick", () => {
    const g1edited = played(1, A, B, ["Aurora", "Vi", "Rell", "Varus", "Gnar"], ["Orianna", "Sejuani", "Jhin", "Leona", "Jayce"]);
    expect(seriesProblems(hard, [g2azirB, g1edited])).toEqual(new Map());
  });

  it("under soft Fearless counts only the same team's earlier pick", () => {
    const soft: RuleSet = { ...hard, fearless: "soft" };
    expect(seriesProblems(soft, [g2azirB, g1])).toEqual(new Map());
    expect([...seriesProblems(soft, [g2azirA, g1]).keys()]).toEqual([2]);
  });

  it("finds nothing with Fearless off", () => {
    expect(seriesProblems({ ...hard, fearless: "off" }, [g2azirB, g1])).toEqual(new Map());
  });

  it("leaves the final game alone when the rules reset it, and checks it when they do not", () => {
    const g3 = played(3, A, B, ["Azir", "Vi", "Rell", "Varus", "Gnar"], ["Orianna", "Sejuani", "Jhin", "Leona", "Jayce"]);
    expect(seriesProblems({ ...hard, resetOnFinalGame: true }, [g3, g1])).toEqual(new Map());
    expect([...seriesProblems(hard, [g3, g1]).keys()]).toEqual([3]);
  });
});

describe("clearsFinalGame", () => {
  it("is true only when the box is ticked, the series is longer than one game and Fearless is on", () => {
    for (const format of [1, 3, 5] as const) {
      for (const fearless of ["hard", "soft", "off"] as const) {
        expect(clearsFinalGame({ format, fearless, resetOnFinalGame: true })).toBe(format > 1 && fearless !== "off");
        expect(clearsFinalGame({ format, fearless, resetOnFinalGame: false })).toBe(false);
      }
    }
  });

  it("agrees with unavailable: nothing is burned in the last game exactly when it is true", () => {
    const games = [played(1, A, B, ["Ahri"], ["Azir"]), played(2, A, B, ["Orianna"], ["Syndra"])];
    for (const fearless of ["hard", "soft", "off"] as const) {
      const rules: RuleSet = { format: 3, fearless, resetOnFinalGame: true };
      expect(unavailable(rules, games, A, 3).size === 0).toBe(clearsFinalGame(rules) || fearless === "off");
    }
  });
});
