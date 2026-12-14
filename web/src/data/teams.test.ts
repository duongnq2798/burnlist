// Matching a typed team name to the store's teams (teams.ts), with made-up teams only.
import { describe, expect, it } from "vitest";
import { matchTeam, notInDataNote } from "./teams";

const teams: Record<string, string> = {
  "T-1": "Alpha Wolves Motors",
  "T-2": "Bravo.X Esports",
  "T-3": "Delta Corp",
  "T-4": "Delta Corp Blue",
  "T-5": "The Alpha Club",
  "T-6": "Alpha Academy",
  "T-7": "Alphabet Soup",
  "T-8": "Echo",
};

describe("matchTeam", () => {
  it("finds an exact name in another case", () => {
    expect(matchTeam(teams, "  delta CORP blue ")).toEqual({ kind: "exact", id: "T-4" });
  });

  it("offers a longer data name for a short form", () => {
    expect(matchTeam(teams, "Alpha Wolves")).toEqual({ kind: "close", ids: ["T-1"] });
  });

  it("ignores punctuation and spaces", () => {
    expect(matchTeam(teams, "bravox")).toEqual({ kind: "close", ids: ["T-2"] });
    expect(matchTeam(teams, "Bravo X")).toEqual({ kind: "close", ids: ["T-2"] });
  });

  it("lets an exact match win over a longer name that contains it", () => {
    expect(matchTeam(teams, "Delta Corp")).toEqual({ kind: "exact", id: "T-3" });
  });

  it("puts names starting with the text first, then the others alphabetically, at most three", () => {
    // Starting with "alpha": Alpha Academy, Alpha Wolves Motors, Alphabet Soup; containing it: The Alpha Club.
    expect(matchTeam(teams, "alpha")).toEqual({ kind: "close", ids: ["T-6", "T-1", "T-7"] });
    expect(matchTeam(teams, "lpha")).toEqual({ kind: "close", ids: ["T-6", "T-1", "T-7"] });
    expect(matchTeam(teams, "alpha c")).toEqual({ kind: "close", ids: ["T-5"] });
  });

  it("finds nothing close for fewer than two letters or digits", () => {
    expect(matchTeam(teams, "a")).toEqual({ kind: "close", ids: [] });
    expect(matchTeam(teams, " . ")).toEqual({ kind: "close", ids: [] });
  });

  it("finds nothing for text that matches no team", () => {
    expect(matchTeam(teams, "Zulu Gaming")).toEqual({ kind: "close", ids: [] });
  });
});

describe("notInDataNote", () => {
  it("says the name is not a team name in the data, and lists the similar names", () => {
    expect(notInDataNote(teams, "Alpha Wolves")).toEqual({
      text: "Alpha Wolves is not a team name in the GRID data, so there is nothing to scout. The board still works.",
      similar: "Teams in the data with a similar name: Alpha Wolves Motors.",
    });
    expect(notInDataNote(teams, "alpha").similar).toBe("Teams in the data with a similar name: Alpha Academy, Alpha Wolves Motors, Alphabet Soup.");
  });

  it("lists nothing when no data team has a similar name", () => {
    expect(notInDataNote(teams, "Zulu Gaming")).toEqual({
      text: "Zulu Gaming is not a team name in the GRID data, so there is nothing to scout. The board still works.",
      similar: null,
    });
  });

  it("does not deny a name that is in the data when the plan was made without it", () => {
    expect(notInDataNote(teams, "Echo")).toEqual({
      text: "Echo is a team in the GRID data, but this series was started without its data, so there is nothing to scout. The board still works.",
      similar: null,
    });
  });
});
