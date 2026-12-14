import { describe, expect, it } from "vitest";
import { newSeries } from "../plan/model";
import { scoutingKey, windowChoices } from "./scoutWindow";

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
