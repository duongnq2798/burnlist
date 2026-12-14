import { describe, expect, it } from "vitest";
import { newSeries } from "./model";
import { exportPlan, importPlan, loadLocal, saveLocal, STORAGE_KEY } from "./storage";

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
