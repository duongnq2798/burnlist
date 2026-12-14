/** A synthetic store for tests. Every ID and event is made up; champion names are public. */
import { STANDARD_ORDER } from "../rules/draftOrder";
import type { Store, StoreGame } from "../data/store";

export const A = "T-ALPHA";
export const B = "T-BRAVO";
export const C = "T-CHARLIE";

/** Picks in slot order; roster order is the order given. Bans: first three, then two. Blue side is `first`
 * unless `firstOnRed` is set. */
export function makeGame(
  id: string, seriesId: string, number: number, first: string, second: string, winner: string,
  firstBans: string[], secondBans: string[], firstPicks: [string, string][], secondPicks: [string, string][],
  patch = "15.1", startedAt = "2030-01-01T10:00:00Z", firstOnRed = false,
): StoreGame {
  const fb = [...firstBans], sb = [...secondBans], fp = firstPicks.map((x) => x[1]), sp = secondPicks.map((x) => x[1]);
  const draft = STANDARD_ORDER.map((slot) => {
    const team = slot.drafter === "first" ? first : second;
    const list = slot.type === "ban" ? (slot.drafter === "first" ? fb : sb) : slot.drafter === "first" ? fp : sp;
    return { type: slot.type, team, champion: list.shift() ?? "None" };
  });
  return {
    id, seriesId, number, patch, startedAt,
    blue: firstOnRed ? second : first, red: firstOnRed ? first : second,
    winner, firstDrafter: first, draft,
    rosters: {
      [first]: firstPicks.map(([player, champion]) => ({ player, champion })),
      [second]: secondPicks.map(([player, champion]) => ({ player, champion })),
    },
  };
}

const alpha = (champs: string[], ids = ["P-A1", "P-A2", "P-A3", "P-A4", "P-A5"]) =>
  champs.map((c, i) => [ids[i]!, c] as [string, string]);
const bravo = (champs: string[]) => champs.map((c, i) => [`P-B${i + 1}`, c] as [string, string]);
const charlie = (champs: string[]) => champs.map((c, i) => [i === 0 ? "P-A1" : `P-C${i + 1}`, c] as [string, string]);

export const fixtureStore: Store = {
  version: 1,
  build: {
    builtAt: "2030-02-01T00:00:00+00:00", dataDir: "synthetic", seriesRead: 3, gamesKept: 5, skipped: [],
    draftOrderDeviations: [], fearlessViolations: [], picksMismatch: [], slotStability: 1, redDraftedFirst: 1,
  },
  teams: { [A]: "Team Alpha", [B]: "Team Bravo", [C]: "Team Charlie" },
  players: { "P-A1": "Alpha Top", "P-B1": "Bravo Top" },
  series: [
    { id: "S-1", event: "Made-up League Spring", stage: "Groups", scheduledStart: "2030-01-01T10:00:00Z", format: "best-of-3" },
    { id: "S-2", event: "Made-up League Spring", stage: "Groups", scheduledStart: "2030-01-08T10:00:00Z", format: "best-of-1" },
    { id: "S-3", event: "Made-up League Summer", stage: "Playoffs", scheduledStart: "2030-06-01T10:00:00Z", format: "best-of-1" },
  ],
  games: [
    // S-1, Alpha vs Bravo, three games. Alpha bans Azir first on blue twice.
    makeGame("G-1", "S-1", 1, A, B, A, ["Azir", "Ahri", "Vi", "Bard", "Lulu"], ["Jhin", "Gnar", "Rell", "Sona", "Zoe"],
      alpha(["K'Sante", "Sejuani", "Orianna", "Varus", "Rakan"]), bravo(["Jayce", "Skarner", "Syndra", "Kalista", "Leona"]),
      "15.1", "2030-01-01T10:00:00Z"),
    makeGame("G-2", "S-1", 2, B, A, B, ["Ezreal", "Aatrox", "Braum", "Nami", "Yuumi"], ["Ashe", "Corki", "Draven", "Taric", "Zyra"],
      bravo(["Rumble", "Vi", "Taliyah", "Xayah", "Alistar"]), alpha(["Gnar", "Lee Sin", "Azir", "Kai'Sa", "Nautilus"]),
      "15.1", "2030-01-01T11:00:00Z"),
    makeGame("G-3", "S-1", 3, A, B, A, ["Azir", "Akali", "Galio", "Karma", "Milio"], ["Annie", "Anivia", "Caitlyn", "Senna", "Pyke"],
      alpha(["Renekton", "Viego", "Ahri", "Aphelios", "Rell"]), bravo(["Aurora", "Wukong", "Yone", "Ezreal", "Poppy"]),
      "15.1", "2030-01-01T12:00:00Z"),
    // S-2, Alpha on red side but drafting first, vs Charlie, one game on a later patch.
    makeGame("G-4", "S-2", 1, A, C, C, ["Jhin", "Gnar", "Rell", "Sona", "Zoe"], ["Azir", "Ahri", "Vi", "Bard", "Lulu"],
      alpha(["K'Sante", "Maokai", "Viktor", "Lucian", "Braum"], ["P-A6", "P-A2", "P-A3", "P-A4", "P-A5"]), charlie(["Camille", "Xin Zhao", "Hwei", "Jinx", "Thresh"]),
      "15.2", "2030-01-08T10:00:00Z", true),
    // S-3, Charlie vs Bravo: P-A1 now plays for Charlie.
    makeGame("G-5", "S-3", 1, C, B, B, ["Azir", "Ahri", "Vi", "Bard", "Lulu"], ["Jhin", "Gnar", "Rell", "Sona", "Zoe"],
      charlie(["K'Sante", "Xin Zhao", "Hwei", "Jinx", "Thresh"]), bravo(["Jayce", "Skarner", "Syndra", "Kalista", "Leona"]),
      "15.2", "2030-06-01T10:00:00Z"),
  ],
};
