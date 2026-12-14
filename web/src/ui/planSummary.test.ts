import { describe, expect, it } from "vitest";
import { emptyGamePlan } from "../plan/model";
import { planSummary } from "./planSummary";

describe("planSummary", () => {
  it("is null for an empty plan, and for one whose notes are only spaces", () => {
    expect(planSummary(emptyGamePlan(3))).toBeNull();
    expect(planSummary({ ...emptyGamePlan(3), notes: "  \n " })).toBeNull();
  });

  it("holds only the notes when only the notes are written", () => {
    expect(planSummary({ ...emptyGamePlan(3), notes: "If they first-pick Azir, answer with Taliyah." })).toEqual({
      bans: [], picks: [], expected: [], notes: "If they first-pick Azir, answer with Taliyah.",
    });
  });

  it("holds every part of a full plan, with only the roles that hold something, in role order", () => {
    const g = emptyGamePlan(2);
    g.bans = ["Azir", "Vi"];
    g.picks.mid = { main: "Orianna", backups: ["Syndra", "Ahri"] };
    g.picks.top = { main: "K'Sante", backups: [] };
    g.picks.support = { main: null, backups: ["Rell"] };
    g.expectedOpponent = ["Jinx"];
    g.notes = "  Ban their jungler.\n";
    expect(planSummary(g)).toEqual({
      bans: ["Azir", "Vi"],
      picks: [
        { role: "top", main: "K'Sante", backups: [] },
        { role: "mid", main: "Orianna", backups: ["Syndra", "Ahri"] },
        { role: "support", main: null, backups: ["Rell"] },
      ],
      expected: ["Jinx"],
      notes: "Ban their jungler.",
    });
  });
});
