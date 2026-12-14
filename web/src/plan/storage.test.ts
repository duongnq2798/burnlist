import { describe, expect, it } from "vitest";
import { fixtureStore } from "../stats/fixture";
import { seriesFromStore } from "../ui/series";
import { clearPlayed, holdsWork, newSeries, restorePlayed } from "./model";
import { clearPrevious, exportPlan, importPlan, loadLocal, loadPrevious, PREVIOUS_KEY, saveLocal, savePrevious, STORAGE_KEY } from "./storage";

const rules = { fearless: "hard" as const, resetOnFinalGame: false, format: 3 as const };

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

describe("newSeries", () => {
  it("has one empty plan per game and blue side by default", () => {
    const s = newSeries({ name: "Us" }, { id: "T-BRAVO", name: "Bravo" }, rules);
    expect(s.games.map((g) => g.gameNumber)).toEqual([1, 2, 3]);
    expect(s.ourSides).toEqual(["blue", "blue", "blue"]);
    expect(s.weDraftFirst).toEqual([true, true, true]);
    expect(s.games[0]!.picks.mid).toEqual({ main: null, backups: [] });
    expect(s.played).toEqual([]);
  });
});

describe("local storage", () => {
  it("round-trips a plan", () => {
    const st = memoryStorage();
    const s = newSeries({ name: "Us" }, { name: "Them" }, rules);
    saveLocal(s, st);
    expect(loadLocal(st)).toEqual({ plan: s, error: null });
  });

  it("is empty with no error when nothing is saved", () => {
    expect(loadLocal(memoryStorage())).toEqual({ plan: null, error: null });
  });

  it("reports corrupt saved state instead of crashing", () => {
    const st = memoryStorage();
    st.setItem(STORAGE_KEY, "{not json");
    const r = loadLocal(st);
    expect(r.plan).toBeNull();
    expect(r.error).toMatch(/saved series/i);
  });
});

describe("export and import", () => {
  it("drops replayed games from an export (they come from GRID data)", () => {
    const s = newSeries({ name: "Us" }, { name: "Them" }, rules);
    const base = { first: "Us", second: "Them", blue: "Us", actions: Array(20).fill(null) };
    s.played = [{ number: 1, ...base, source: "replay" }, { number: 2, ...base, source: "manual" }];
    const back = importPlan(exportPlan(s));
    expect(back.error).toBeNull();
    expect(back.plan!.played.map((g) => g.number)).toEqual([2]);
  });

  it("keeps the replayed series id in browser storage but never in an export", () => {
    const s = { ...newSeries({ name: "Us" }, { name: "Them" }, rules), replayOf: "S-1" };
    const storage = memoryStorage();
    saveLocal(s, storage);
    expect(loadLocal(storage).plan!.replayOf).toBe("S-1");
    const file = exportPlan(s);
    expect(file).not.toContain("replayOf");
    expect(file).not.toContain("S-1");
    expect(importPlan(file).plan!.replayOf).toBeUndefined();
  });

  it("drops a replayed series id from an imported file, so an import keeps the empty window", () => {
    const s = newSeries({ name: "Us" }, { name: "Them" }, rules);
    const back = importPlan(JSON.stringify({ ...s, replayOf: "S-1" }));
    expect(back.error).toBeNull();
    expect(back.plan!.replayOf).toBeUndefined();
  });

  it("rejects text that is not a plan", () => {
    expect(importPlan("not json")).toEqual({ plan: null, error: expect.stringMatching(/not a Burnlist plan/) });
    expect(importPlan("{}").error).toMatch(/not a Burnlist plan/);
    const s = newSeries({ name: "Us" }, { name: "Them" }, rules);
    expect(importPlan(JSON.stringify({ ...s, rules: { ...rules, fearless: "maybe" } })).error).toMatch(/not a Burnlist plan/);
  });
});

describe("import rejects damaged plans", () => {
  const base = () => JSON.parse(exportPlan(newSeries({ name: "Us" }, { name: "Them" }, rules)));
  const damaged: [string, (p: Record<string, any>) => void][] = [
    ["a role set to null", (p) => { p.games[0].picks.top = null; }],
    ["backups that are not a list", (p) => { p.games[0].picks.mid.backups = "Ahri"; }],
    ["a main pick that is a number", (p) => { p.games[0].picks.bot.main = 7; }],
    ["draft actions that are not names", (p) => {
      p.played = [{ number: 1, first: "a", second: "b", blue: "a", actions: Array(20).fill(7), source: "manual" }];
    }],
    ["a side that is not blue or red", (p) => { p.ourSides[0] = "green"; }],
    ["a game count that does not match the format", (p) => { p.games.pop(); }],
    ["a game number outside the series", (p) => { p.games[0].gameNumber = 9; }],
  ];
  for (const [what, damage] of damaged) {
    it(`rejects ${what}`, () => {
      const p = base();
      damage(p);
      expect(importPlan(JSON.stringify(p))).toEqual({ plan: null, error: "That file is not a Burnlist plan." });
    });
  }

  it("still accepts an undamaged export", () => {
    expect(importPlan(JSON.stringify(base())).plan).not.toBeNull();
  });
});

describe("a lineup with a typed name", () => {
  const withTyped = () => {
    const s = newSeries({ name: "Us" }, { id: "T-BRAVO", name: "Bravo" }, rules);
    s.opponentLineup = ["P-B1", "New Signing", "P-B3", "P-B4", "P-B5"];
    s.played = [
      { number: 1, first: "Us", second: "T-BRAVO", blue: "Us", actions: Array(20).fill("Champ"), source: "replay" },
      { number: 2, first: "T-BRAVO", second: "Us", blue: "Us", actions: Array(20).fill(null), source: "manual" },
    ];
    return s;
  };

  it("still loads from browser storage", () => {
    const st = memoryStorage();
    saveLocal(withTyped(), st);
    expect(loadLocal(st).plan?.opponentLineup).toEqual(["P-B1", "New Signing", "P-B3", "P-B4", "P-B5"]);
  });

  it("still exports and imports, and the file holds no numbers from the GRID data", () => {
    const text = exportPlan(withTyped());
    expect(importPlan(text).plan?.opponentLineup).toEqual(["P-B1", "New Signing", "P-B3", "P-B4", "P-B5"]);
    // Every number in the file is a plan setting or a game number, never a count or rate from the store.
    const numbers: string[] = [];
    const walk = (x: unknown, key: string) => {
      if (typeof x === "number") numbers.push(key);
      else if (Array.isArray(x)) x.forEach((v) => walk(v, key));
      else if (x && typeof x === "object") Object.entries(x).forEach(([k, v]) => walk(v, k));
    };
    walk(JSON.parse(text), "");
    expect(new Set(numbers)).toEqual(new Set(["version", "format", "gameNumber", "number"]));
    expect(JSON.parse(text).played.map((g: { source: string }) => g.source)).toEqual(["manual"]);
  });
});

describe("holdsWork", () => {
  const fresh = () => newSeries({ name: "Alpha Test" }, { name: "Bravo Test" }, rules);
  const played = (source: "manual" | "replay") => ({ number: 1, first: "Alpha Test", second: "Bravo Test", blue: "Alpha Test", actions: Array(20).fill(null), source });

  it("is false for a plan just made", () => {
    expect(holdsWork(fresh())).toBe(false);
  });

  it("is true for each kind of the user's own work", () => {
    const cases: ((p: ReturnType<typeof fresh>) => void)[] = [
      (p) => { p.games[1]!.bans = ["Azir"]; },
      (p) => { p.games[2]!.picks.mid.main = "Ahri"; },
      (p) => { p.games[0]!.picks.bot.backups = ["Varus"]; },
      (p) => { p.games[0]!.expectedOpponent = ["Jinx"]; },
      (p) => { p.games[1]!.notes = "ban their jungler"; },
      (p) => { p.played = [played("manual")]; },
    ];
    for (const change of cases) {
      const p = fresh();
      change(p);
      expect(holdsWork(p)).toBe(true);
    }
  });

  it("is false for a plan whose only games were replayed from GRID data, or whose notes are blank", () => {
    const p = fresh();
    p.played = [played("replay")];
    p.games[0]!.notes = "  \n";
    expect(holdsWork(p)).toBe(false);
  });
});

describe("the previous plan", () => {
  const plan = () => {
    const p = newSeries({ name: "Alpha Test" }, { name: "Bravo Test" }, rules);
    p.games[0]!.notes = "keep me";
    return p;
  };

  it("is saved and loaded under its own key, next to the current plan", () => {
    const storage = memoryStorage();
    const current = newSeries({ name: "Charlie Test" }, { name: "Delta Test" }, rules);
    saveLocal(current, storage);
    savePrevious(plan(), storage);
    expect(PREVIOUS_KEY).not.toBe(STORAGE_KEY);
    expect(loadPrevious(storage)).toEqual(plan());
    expect(loadLocal(storage).plan).toEqual(current);
  });

  it("keeps one plan only: a later one overwrites it", () => {
    const storage = memoryStorage();
    savePrevious(plan(), storage);
    const later = newSeries({ name: "Echo Test" }, { name: "Foxtrot Test" }, rules);
    savePrevious(later, storage);
    expect(loadPrevious(storage)).toEqual(later);
    expect(storage.length).toBe(1);
  });

  it("is null when missing, damaged or not a plan, and can be cleared", () => {
    const storage = memoryStorage();
    expect(loadPrevious(storage)).toBeNull();
    storage.setItem(PREVIOUS_KEY, "{not json");
    expect(loadPrevious(storage)).toBeNull();
    storage.setItem(PREVIOUS_KEY, JSON.stringify({ version: 1 }));
    expect(loadPrevious(storage)).toBeNull();
    savePrevious(plan(), storage);
    clearPrevious(storage);
    expect(loadPrevious(storage)).toBeNull();
    expect(storage.getItem(PREVIOUS_KEY)).toBeNull();
  });
});

describe("clearPlayed and restorePlayed", () => {
  const game = (number: number, champion: string) => ({
    number, first: "Alpha Test", second: "Bravo Test", blue: "Alpha Test",
    actions: Array.from({ length: 20 }, (_, i) => (i === 6 ? champion : `Ban${i}`)), source: "manual" as const,
  });
  const withGames = () => ({ ...newSeries({ name: "Alpha Test" }, { name: "Bravo Test" }, rules), played: [game(1, "Ahri"), game(2, "Azir")] });

  it("takes the game out of the plan and hands back exactly that game", () => {
    const p = withGames();
    const r = clearPlayed(p, 2);
    expect(r.plan.played.map((g) => g.number)).toEqual([1]);
    expect(r.cleared).toBe(p.played[1]);
    expect(p.played).toHaveLength(2); // the plan passed in is not changed
  });

  it("hands back null and the same plan when the game was not played", () => {
    const p = withGames();
    const r = clearPlayed(p, 3);
    expect(r.cleared).toBeNull();
    expect(r.plan).toBe(p);
  });

  it("puts a cleared game back as it was, in game order", () => {
    const p = withGames();
    const { plan: cleared, cleared: g1 } = clearPlayed(p, 1);
    const back = restorePlayed(cleared, g1!);
    expect(back!.played).toEqual(p.played);
    expect(back!.played[0]).toBe(g1);
  });

  it("does not put a cleared game back over a newer draft for the same game", () => {
    const p = withGames();
    const { plan: cleared, cleared: g2 } = clearPlayed(p, 2);
    const redone = { ...cleared, played: [...cleared.played, game(2, "Orianna")] };
    expect(restorePlayed(redone, g2!)).toBeNull();
  });
});

describe("plans whose games do not fit together", () => {
  const manual = (number: number, first = "Alpha Test", second = "Bravo Test", blue = first, pick = "Jinx") => ({
    number, first, second, blue, source: "manual" as const,
    actions: Array.from({ length: 20 }, (_, i) => (i === 6 ? pick : `Ban${i}-${number}`)),
  });
  const valid = () => ({ ...newSeries({ name: "Alpha Test" }, { name: "Bravo Test" }, { ...rules, fearless: "soft" as const }), played: [manual(1), manual(2, "Bravo Test", "Alpha Test", "Alpha Test")] });
  const asFile = (p: unknown) => JSON.stringify(p);

  it("takes a plan whose games fit together", () => {
    expect(importPlan(asFile(valid())).plan).not.toBeNull();
  });

  it("rejects two played games with the same number", () => {
    const p = valid();
    p.played.push(manual(2, "Alpha Test", "Bravo Test", "Alpha Test", "Syndra"));
    const r = importPlan(asFile(p));
    expect(r.plan).toBeNull();
    expect(r.error).toBe("That file is not a usable Burnlist plan: game 2 is entered twice.");
  });

  it("rejects a played game whose teams are not the plan's two teams", () => {
    for (const g of [
      manual(2, "Charlie Test", "Alpha Test", "Charlie Test"), // a third team
      manual(2, "Alpha Test", "Alpha Test"),                  // one team twice
      manual(2, "Alpha Test", "Bravo Test", "Charlie Test"),  // blue is neither
    ]) {
      const p = { ...valid(), played: [manual(1), g] };
      const r = importPlan(asFile(p));
      expect(r.plan).toBeNull();
      expect(r.error).toBe("That file is not a usable Burnlist plan: game 2 is not between Alpha Test and Bravo Test.");
    }
  });

  it("rejects games out of order or numbered alike", () => {
    const p = valid();
    p.games = p.games.map((g) => ({ ...g, gameNumber: 1 }));
    const r = importPlan(asFile(p));
    expect(r.plan).toBeNull();
    expect(r.error).toBe("That file is not a usable Burnlist plan: the plan for game 2 is numbered 1.");
  });

  it("keeps a plan with a replayed game, whose teams are store ids, in storage, and exports it", () => {
    const { plan, queue } = seriesFromStore(fixtureStore, "S-1", "T-ALPHA");
    const withReplay = { ...plan, played: [queue[0]!, { ...manual(2, "T-BRAVO", "T-ALPHA", "T-BRAVO") }] };
    const s = memoryStorage();
    saveLocal(withReplay, s);
    expect(loadLocal(s)).toEqual({ plan: withReplay, error: null });
    const back = importPlan(exportPlan(withReplay));
    expect(back.error).toBeNull();
    expect(back.plan!.played.map((g) => g.number)).toEqual([2]);
  });

  it("starts a new series when the saved plan is damaged this way", () => {
    const s = memoryStorage();
    const p = valid();
    p.played.push(manual(1));
    s.setItem(STORAGE_KEY, JSON.stringify(p));
    expect(loadLocal(s)).toEqual({ plan: null, error: "The saved series could not be read, so a new one was started." });
  });
});
