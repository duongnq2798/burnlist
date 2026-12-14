// The store check and loader (store.ts), over the synthetic fixture store only.
import { afterEach, describe, expect, it, vi } from "vitest";
import { fixtureStore } from "../stats/fixture";
import { checkStore, loadStore } from "./store";

/** A deep copy of the fixture store as plain JSON, as the server would send it. */
const copy = (): any => JSON.parse(JSON.stringify(fixtureStore));
const problemOf = (x: unknown) => {
  const r = checkStore(x);
  return r.ok ? null : r.problem;
};

describe("checkStore", () => {
  it("accepts the fixture store", () => {
    expect(checkStore(copy())).toEqual({ ok: true, store: copy() });
  });

  it("accepts the optional linesSkipped fields when present", () => {
    const s = copy();
    s.build.linesSkipped = { "S-1": 2 };
    s.series[0].linesSkipped = 2;
    expect(problemOf(s)).toBeNull();
  });

  it("rejects what is not a version 1 store object", () => {
    expect(problemOf(null)).toBe("the store is not an object");
    expect(problemOf([])).toBe("the store is not an object");
    const s = copy(); s.version = 2;
    expect(problemOf(s)).toBe("version is not 1");
  });

  it("names the first problem in a game by its path", () => {
    const s = copy(); s.games[3].draft[3].champion = 7;
    expect(problemOf(s)).toBe("games[3].draft[3].champion is not a string");
    const t = copy(); t.games[0].draft[0].type = "swap";
    expect(problemOf(t)).toBe('games[0].draft[0].type is not "ban" or "pick"');
    const u = copy(); delete u.games[1].firstDrafter;
    expect(problemOf(u)).toBe("games[1].firstDrafter is not a string");
  });

  it("checks game numbers, nullable strings and rosters", () => {
    const s = copy(); s.games[0].number = 0;
    expect(problemOf(s)).toBe("games[0].number is not an integer of 1 or more");
    const s2 = copy(); s2.games[0].number = 1.5;
    expect(problemOf(s2)).toBe("games[0].number is not an integer of 1 or more");
    const n = copy(); n.games[0].winner = null; n.games[0].patch = null; n.games[0].startedAt = null;
    expect(problemOf(n)).toBeNull();
    const w = copy(); w.games[2].patch = 15.1;
    expect(problemOf(w)).toBe("games[2].patch is not a string or null");
    const r = copy(); r.games[0].rosters["T-ALPHA"] = "P-A1";
    expect(problemOf(r)).toBe("games[0].rosters.T-ALPHA is not an array");
    const r2 = copy(); r2.games[0].rosters["T-ALPHA"][4].player = null;
    expect(problemOf(r2)).toBe("games[0].rosters.T-ALPHA[4].player is not a string");
  });

  it("checks series, build, teams and players", () => {
    const s = copy(); s.series[1].scheduledStart = null;
    expect(problemOf(s)).toBe("series[1].scheduledStart is not a string");
    const f = copy(); f.series[0].format = null;
    expect(problemOf(f)).toBeNull();
    const b = copy(); b.build.skipped = {};
    expect(problemOf(b)).toBe("build.skipped is not an array");
    const t = copy(); t.teams["T-ALPHA"] = 1;
    expect(problemOf(t)).toBe("teams.T-ALPHA is not a string");
    const p = copy(); p.players = [];
    expect(problemOf(p)).toBe("players is not an object");
    const g = copy(); g.games = {};
    expect(problemOf(g)).toBe("games is not an array");
  });

  it("reports the first problem only, and rejects the whole store for it", () => {
    const s = copy(); s.games[1].blue = 1; s.games[4].red = 2;
    expect(checkStore(s)).toEqual({ ok: false, problem: "games[1].blue is not a string" });
  });
});

describe("loadStore", () => {
  afterEach(() => vi.unstubAllGlobals());
  const respond = (status: number, body: string) =>
    vi.stubGlobal("fetch", vi.fn(async () => new Response(body, { status })));

  it("returns the store when the server sends a good one", async () => {
    respond(200, JSON.stringify(fixtureStore));
    expect(await loadStore()).toEqual({ kind: "store", store: copy() });
  });

  it("returns missing when the server answers 404", async () => {
    respond(404, '{"error": "no store"}');
    expect(await loadStore()).toEqual({ kind: "missing" });
  });

  it("returns missing when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network down"); }));
    expect(await loadStore()).toEqual({ kind: "missing" });
  });

  it("returns damaged with the problem when the store does not pass the check", async () => {
    const s = copy(); s.games[0].draft[2].team = null;
    respond(200, JSON.stringify(s));
    expect(await loadStore()).toEqual({ kind: "damaged", problem: "games[0].draft[2].team is not a string" });
  });

  it("returns damaged when the body is not JSON", async () => {
    respond(200, "{ not json");
    expect(await loadStore()).toEqual({ kind: "damaged", problem: "the file is not valid JSON" });
  });
});
