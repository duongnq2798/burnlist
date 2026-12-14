import { describe, expect, it } from "vitest";
import { newSeries } from "../plan/model";
import { emptyWindowLine, scoutingKey, windowChoiceCounts, windowChoices } from "./scoutWindow";
import { B, fixtureStore } from "../stats/fixture";

const rules = { fearless: "hard" as const, resetOnFinalGame: false, format: 3 as const };
const plan = (them: { id?: string; name: string }, replayOf?: string) =>
  ({ ...newSeries({ id: "T-ALPHA", name: "Alpha Test" }, them, rules), ...(replayOf ? { replayOf } : {}) });

describe("scoutingKey", () => {
  it("changes when the opponent changes, though neither plan is a replay", () => {
    expect(scoutingKey(plan({ id: "T-BRAVO", name: "Bravo Test" })))
      .not.toBe(scoutingKey(plan({ id: "T-CHARLIE", name: "Charlie Test" })));
  });

  it("changes when our team changes", () => {
    const a = plan({ id: "T-BRAVO", name: "Bravo Test" });
    const b = { ...a, us: { id: "T-DELTA", name: "Delta Test" } };
    expect(scoutingKey(a)).not.toBe(scoutingKey(b));
  });

  it("stays the same for the same teams, so editing the plan keeps the window", () => {
    const a = plan({ id: "T-BRAVO", name: "Bravo Test" });
    const edited = { ...a, games: a.games.map((g) => ({ ...g, notes: "ban their jungler" })) };
    expect(scoutingKey(edited)).toBe(scoutingKey(a));
  });

  it("uses a typed name for a team not in the data", () => {
    expect(scoutingKey(plan({ name: "Echo Test" }))).not.toBe(scoutingKey(plan({ name: "Foxtrot Test" })));
  });

  it("differs between a replay and a plan of the same teams, and between two replays", () => {
    const p = plan({ id: "T-BRAVO", name: "Bravo Test" });
    const r1 = plan({ id: "T-BRAVO", name: "Bravo Test" }, "S-1");
    const r2 = plan({ id: "T-BRAVO", name: "Bravo Test" }, "S-2");
    expect(new Set([scoutingKey(p), scoutingKey(r1), scoutingKey(r2)]).size).toBe(3);
  });
});

describe("windowChoices", () => {
  it("lists the team's values, ticked when chosen", () => {
    expect(windowChoices(["Cup A", "League B"], ["League B"])).toEqual([
      { value: "Cup A", checked: false, foreign: false },
      { value: "League B", checked: true, foreign: false },
    ]);
  });

  it("keeps a chosen value the team never played, ticked and marked, after the team's own", () => {
    expect(windowChoices(["Cup A"], ["League Z", "Cup A"])).toEqual([
      { value: "Cup A", checked: true, foreign: false },
      { value: "League Z", checked: true, foreign: true },
    ]);
  });

  it("lists only the team's values when nothing is chosen", () => {
    expect(windowChoices(["1.01", "1.02"], undefined).map((c) => c.value)).toEqual(["1.01", "1.02"]);
  });
});

// Team Bravo in the synthetic store: three games of "Made-up League Spring" on patch 15.1 (S-1) and one of
// "Made-up League Summer" on patch 15.2 (S-3).
const spring = "Made-up League Spring";
const summer = "Made-up League Summer";
const counts = (w: Parameters<typeof windowChoiceCounts>[2]) => {
  const c = windowChoiceCounts(fixtureStore, B, w);
  return { events: Object.fromEntries(c.events), patches: Object.fromEntries(c.patches), inWindow: c.inWindow };
};

describe("windowChoiceCounts", () => {
  it("with no box ticked, counts every game of the team by event and by patch", () => {
    expect(counts({})).toEqual({ events: { [spring]: 3, [summer]: 1 }, patches: { "15.1": 3, "15.2": 1 }, inWindow: 4 });
  });

  it("with one event ticked, counts each patch among that event's games, and each event as it would add", () => {
    expect(counts({ events: [summer] })).toEqual({ events: { [spring]: 3, [summer]: 1 }, patches: { "15.1": 0, "15.2": 1 }, inWindow: 1 });
  });

  it("with an event and a patch that share games, counts both ways", () => {
    expect(counts({ events: [summer], patches: ["15.2"] })).toEqual({ events: { [spring]: 0, [summer]: 1 }, patches: { "15.1": 0, "15.2": 1 }, inWindow: 1 });
  });

  it("with an event and a patch that share no game, shows the window empty and where the games are", () => {
    expect(counts({ events: [summer], patches: ["15.1"] })).toEqual({ events: { [spring]: 3, [summer]: 0 }, patches: { "15.1": 0, "15.2": 1 }, inWindow: 0 });
  });

  it("counts within the dates, and gives 0 for a ticked value the team never played", () => {
    const c = windowChoiceCounts(fixtureStore, B, { to: "2030-03-01", events: ["Not Played Cup"] });
    expect(Object.fromEntries(c.events)).toEqual({ [spring]: 3, [summer]: 0, "Not Played Cup": 0 });
  });
});

describe("emptyWindowLine", () => {
  it("says the ticked choices share no game, naming only what is set", () => {
    expect(emptyWindowLine({ events: [summer], patches: ["15.1"] }, "Team Bravo", 0))
      .toBe("No game of Team Bravo matches the ticked events and patches together. The number by each box is how many games it would hold with the rest of the window.");
    expect(emptyWindowLine({ events: [summer], patches: ["15.1"], from: "2030-01-01" }, "Team Bravo", 0))
      .toBe("No game of Team Bravo matches the ticked events, patches and dates together. The number by each box is how many games it would hold with the rest of the window.");
    expect(emptyWindowLine({ from: "2031-01-01" }, "Team Bravo", 0))
      .toBe("No game of Team Bravo matches the dates. The number by each box is how many games it would hold with the rest of the window.");
  });

  it("says nothing when the window holds games, when nothing is set, or when the dates are reversed (their own line)", () => {
    expect(emptyWindowLine({ events: [summer] }, "Team Bravo", 1)).toBeNull();
    expect(emptyWindowLine({}, "Team Bravo", 0)).toBeNull();
    expect(emptyWindowLine({ from: "2031-01-01", to: "2030-01-01", events: [summer] }, "Team Bravo", 0)).toBeNull();
  });
});
