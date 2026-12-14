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

  it("rejects text that is not a plan", () => {
    expect(importPlan("not json")).toEqual({ plan: null, error: expect.stringMatching(/not a Burnlist plan/) });
    expect(importPlan("{}").error).toMatch(/not a Burnlist plan/);
    const s = newSeries({ name: "Us" }, { name: "Them" }, rules);
    expect(importPlan(JSON.stringify({ ...s, rules: { ...rules, fearless: "maybe" } })).error).toMatch(/not a Burnlist plan/);
  });
});
