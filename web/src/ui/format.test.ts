import { describe, expect, it } from "vitest";
import { rate } from "../stats/wilson";
import { backNotice, burnRuleNote, burnStripWords, clearedNotice, dateRangeProblem, noMatchLine, poolStruckNote, formatDay, formatRate, formatShare, gameBreakdown, keptNotice, noticeCloseButton, poolDetail, replacedNotice, restoredNotice, replayWindow, teamNote } from "./format";

describe("formatRate", () => {
  it("states count, total, share and interval, and labels small samples", () => {
    expect(formatRate(rate(4, 9), "banned in")).toBe("banned in 4 of 9 games (44%, 95% interval 19–73%), small sample");
  });

  it("drops the label from 10 games", () => {
    expect(formatRate(rate(5, 10), "won")).toBe("won 5 of 10 games (50%, 95% interval 24–76%)");
  });

  it("says no games for an empty total", () => {
    expect(formatRate(rate(0, 0), "banned in")).toBe("no games");
  });

  it("uses the singular for one game", () => {
    expect(formatRate(rate(1, 1), "won")).toBe("won 1 of 1 game (100%, 95% interval 21–100%), small sample");
  });
});

describe("formatShare", () => {
  it("is a short share with its count", () => {
    expect(formatShare(rate(4, 9))).toBe("4/9");
    expect(formatShare(rate(0, 0))).toBe("–");
  });
});

describe("gameBreakdown", () => {
  it("lists game numbers in order, only those with a count", () => {
    expect(gameBreakdown({ 3: 1, 1: 2, 2: 0 })).toBe("game 1 ×2, game 3 ×1");
  });

  it("handles a champion played in one game number only", () => {
    expect(gameBreakdown({ 2: 3 })).toBe("game 2 ×3");
  });

  it("orders game 4 and 5 after the others, numerically", () => {
    expect(gameBreakdown({ 5: 1, 10: 1, 4: 2, 1: 1 })).toBe("game 1 ×1, game 4 ×2, game 5 ×1, game 10 ×1");
  });
});

describe("poolDetail", () => {
  it("gives the win rate with count, total and interval, then the game numbers", () => {
    expect(poolDetail(rate(1, 2), { 1: 2 })).toBe(`${formatRate(rate(1, 2), "won")}; played in game 1 ×2`);
    expect(poolDetail(rate(1, 2), { 1: 2 })).toContain("won 1 of 2 games");
    expect(poolDetail(rate(1, 2), { 1: 2 })).toContain("small sample");
  });

  it("drops the small sample mark from 10 games", () => {
    expect(poolDetail(rate(6, 12), { 1: 4, 4: 5, 5: 3 }))
      .toBe("won 6 of 12 games (50%, 95% interval 25–75%); played in game 1 ×4, game 4 ×5, game 5 ×3");
  });
});

describe("teamNote", () => {
  const names: Record<string, string> = { "T-ALPHA": "Team Alpha", "T-CHARLIE": "Team Charlie" };
  const nameOf = (t: string) => names[t] ?? t;

  it("is null when every game was for the scouted team", () => {
    expect(teamNote([{ team: "T-ALPHA", games: 3 }], "T-ALPHA", nameOf)).toBeNull();
  });

  it("names every team with its games when some were for another team", () => {
    expect(teamNote([{ team: "T-ALPHA", games: 2 }, { team: "T-CHARLIE", games: 1 }], "T-ALPHA", nameOf))
      .toBe("for Team Alpha 2, Team Charlie 1");
    expect(teamNote([{ team: "T-CHARLIE", games: 1 }], "T-ALPHA", nameOf)).toBe("for Team Charlie 1");
  });

  it("falls back to the id for a team without a display name", () => {
    expect(teamNote([{ team: "T-ZULU", games: 4 }], "T-ALPHA", nameOf)).toBe("for T-ZULU 4");
  });
});

describe("formatDay", () => {
  it("writes a YYYY-MM-DD day as day, short month and year", () => {
    expect(formatDay("2025-01-24")).toBe("24 Jan 2025");
    expect(formatDay("2030-12-01")).toBe("1 Dec 2030");
  });
});

describe("replayWindow", () => {
  const replay = { day: "2025-01-24", to: "2025-01-23" };

  it("says the counts are games before the series, and offers to count every game", () => {
    expect(replayWindow(replay, "2025-01-23", true, "Team Alpha")).toEqual({
      text: "Games before this series (24 Jan 2025), as a coach would have had them.",
      button: "Count every game in the data",
      nextTo: undefined,
    });
  });

  it("says when the team has no games before the series, and still offers to count every game", () => {
    expect(replayWindow(replay, "2025-01-23", false, "Team Alpha")).toEqual({
      text: "No games of Team Alpha before this series in the data.",
      button: "Count every game in the data",
      nextTo: undefined,
    });
  });

  it("offers to go back to games before the series once the end date is cleared or changed", () => {
    const back = { text: "The window does not end before this series (24 Jan 2025).", button: "Count only games before it", nextTo: "2025-01-23" };
    expect(replayWindow(replay, undefined, true, "Team Alpha")).toEqual(back);
    expect(replayWindow(replay, "2025-03-01", true, "Team Alpha")).toEqual(back);
  });
});

describe("plan replacement notices", () => {
  const plan = { us: { name: "Alpha Test" }, them: { name: "Bravo Test" } };

  it("says which plan was replaced, which is back, and which is kept from before", () => {
    expect(replacedNotice(plan)).toBe("The plan for Alpha Test vs Bravo Test was replaced.");
    expect(backNotice(plan)).toBe("The plan for Alpha Test vs Bravo Test is back.");
    expect(keptNotice(plan)).toBe("The plan for Alpha Test vs Bravo Test, replaced earlier, is kept.");
  });
});

describe("noticeCloseButton", () => {
  it("is Forget it, and lets the kept plan go, when the notice offers Bring it back", () => {
    expect(noticeCloseButton(true)).toEqual({ label: "Forget it", forgetsKeptPlan: true });
  });

  it("is Dismiss, and changes nothing in storage, for any other notice", () => {
    expect(noticeCloseButton(false)).toEqual({ label: "Dismiss", forgetsKeptPlan: false });
  });
});

describe("clearedNotice", () => {
  it("says which game's draft was cleared and offers Undo", () => {
    expect(clearedNotice(2, false)).toEqual({ text: "Game 2's draft was cleared.", undo: true });
  });

  it("offers no Undo once a new draft has been entered for that game", () => {
    expect(clearedNotice(2, true)).toEqual({
      text: "Game 2's draft was cleared. A new draft has been entered for game 2 since, so Undo is no longer offered.",
      undo: false,
    });
  });
});

describe("restoredNotice", () => {
  it("says the cleared game is back", () => {
    expect(restoredNotice(2)).toBe("Game 2's draft is back.");
  });
});

describe("burnRuleNote", () => {
  const rule = {
    hard: "Picked champions are burned for both teams.",
    soft: "Picked champions are burned for the team that picked them.",
    off: "Standard draft: nothing is burned.",
  };

  it("adds the final-game sentence only when the list is really cleared: Bo3 or Bo5 with Fearless on", () => {
    for (const format of [1, 3, 5] as const) {
      for (const fearless of ["hard", "soft", "off"] as const) {
        const clears = format > 1 && fearless !== "off";
        expect(burnRuleNote({ format, fearless, resetOnFinalGame: true }))
          .toBe(clears ? `${rule[fearless]} The list is cleared for game ${format}.` : rule[fearless]);
        expect(burnRuleNote({ format, fearless, resetOnFinalGame: false })).toBe(rule[fearless]);
      }
    }
  });
});

describe("dateRangeProblem", () => {
  it("says, in words, that From is after To", () => {
    expect(dateRangeProblem("2026-06-01", "2025-06-01"))
      .toBe("From (1 Jun 2026) is after To (1 Jun 2025), so no game can be in the window. Change one of the dates.");
  });

  it("has nothing to say when From is before To, or equal to it (a one-day window)", () => {
    expect(dateRangeProblem("2025-06-01", "2026-06-01")).toBeNull();
    expect(dateRangeProblem("2025-06-01", "2025-06-01")).toBeNull();
  });

  it("has nothing to say when either date, or both, is empty", () => {
    expect(dateRangeProblem(undefined, "2025-06-01")).toBeNull();
    expect(dateRangeProblem("2026-06-01", undefined)).toBeNull();
    expect(dateRangeProblem(undefined, undefined)).toBeNull();
  });
});

describe("wording that depends on the draft rule", () => {
  it("names the strip, its empty rows and its markup by what they hold", () => {
    expect(burnStripWords("hard")).toEqual({ label: "Burned champions", empty: "nothing burned yet", struck: true });
    expect(burnStripWords("soft")).toEqual({ label: "Burned champions", empty: "nothing burned yet", struck: true });
    expect(burnStripWords("off")).toEqual({ label: "Champions picked so far", empty: "nothing picked yet", struck: false });
  });

  it("gives the draft pop-up's no-match line without 'burned' under standard draft", () => {
    expect(noMatchLine("hard", "Zz")).toBe("No free champion matches “Zz”. It may be burned or already in this draft.");
    expect(noMatchLine("soft", "Zz")).toBe("No free champion matches “Zz”. It may be burned or already in this draft.");
    expect(noMatchLine("off", "Zz")).toBe("No champion matches “Zz”. It may already be in this draft.");
  });

  it("explains struck pools only when something can be burned", () => {
    expect(poolStruckNote("hard", "Team Bravo")).toBe("Struck through: burned for Team Bravo in this series.");
    expect(poolStruckNote("soft", "Team Bravo")).toBe("Struck through: burned for Team Bravo in this series.");
    expect(poolStruckNote("off", "Team Bravo")).toBeNull();
  });
});
