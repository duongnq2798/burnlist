import { clearsFinalGame } from "../rules/engine";
import type { RuleSet } from "../rules/types";
import type { Rate } from "../stats/wilson";

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** "banned in 4 of 9 games (44%, 95% interval 19–73%), small sample" — every rate with its count and interval. */
export function formatRate(r: Rate, verb: string): string {
  if (r.total === 0 || r.share === null) return "no games";
  const games = r.total === 1 ? "game" : "games";
  const text = `${verb} ${r.count} of ${r.total} ${games} (${pct(r.share)}, 95% interval ${Math.round(r.low * 100)}–${pct(r.high)})`;
  return r.small ? `${text}, small sample` : text;
}

/** Compact "4/9" for tables, with the full sentence in a title attribute. */
export function formatShare(r: Rate): string {
  return r.total === 0 ? "–" : `${r.count}/${r.total}`;
}

/** "game 1 ×2, game 3 ×1": in which game number of a series a champion was played, in game-number order,
 * only game numbers with a count. */
export function gameBreakdown(byGameNumber: Record<number, number>): string {
  return Object.entries(byGameNumber)
    .map(([n, c]) => [Number(n), c] as const)
    .filter(([, c]) => c > 0)
    .sort((a, b) => a[0] - b[0])
    .map(([n, c]) => `game ${n} ×${c}`)
    .join(", ");
}

/** A pool row's detail: the win rate worded by formatRate (count, total, interval, small sample), then the
 * game numbers it was played in. */
export function poolDetail(wins: Rate, byGameNumber: Record<number, number>): string {
  const games = gameBreakdown(byGameNumber);
  return games ? `${formatRate(wins, "won")}; played in ${games}` : formatRate(wins, "won");
}

/** "for Team Alpha 2, Team Charlie 1": which teams a pool row's games were for, with games for each, or null when
 * every game was for the scouted team. */
export function teamNote(teams: { team: string; games: number }[], scouted: string, nameOf: (team: string) => string): string | null {
  if (teams.every((t) => t.team === scouted)) return null;
  return `for ${teams.map((t) => `${nameOf(t.team)} ${t.games}`).join(", ")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "24 Jan 2025" for the day "2025-01-24". */
export function formatDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return `${d} ${MONTHS[m! - 1]} ${y}`;
}

/** The line above the scouting counts of a replayed series, and its one button: what it says and the end date
 * pressing it sets for both teams. One button whose label and action change, so it keeps keyboard focus. */
export function replayWindow(
  replay: { day: string; to: string },
  currentTo: string | undefined,
  hasEarlierGames: boolean,
  teamName: string,
): { text: string; button: string; nextTo: string | undefined } {
  if (currentTo !== replay.to) {
    return { text: `The window does not end before this series (${formatDay(replay.day)}).`, button: "Count only games before it", nextTo: replay.to };
  }
  return {
    text: hasEarlierGames
      ? `Games before this series (${formatDay(replay.day)}), as a coach would have had them.`
      : `No games of ${teamName} before this series in the data.`,
    button: "Count every game in the data",
    nextTo: undefined,
  };
}

type Titled = { us: { name: string }; them: { name: string } };
const planTitle = (p: Titled) => `the plan for ${p.us.name} vs ${p.them.name}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The notice when an action replaced a plan that held work. */
export function replacedNotice(p: Titled): string {
  return `${capital(planTitle(p))} was replaced.`;
}

/** The notice when "Bring it back" made `p` the plan again. */
export function backNotice(p: Titled): string {
  return `${capital(planTitle(p))} is back.`;
}

/** The notice on loading the page while a replaced plan is kept in browser storage. */
export function keptNotice(p: Titled): string {
  return `${capital(planTitle(p))}, replaced earlier, is kept.`;
}

/** The notice's closing button: "Forget it" when the notice offers "Bring it back" (pressing it lets the kept plan
 * go, from browser storage too), "Dismiss" otherwise (it only hides the notice). */
export function noticeCloseButton(offersBack: boolean): { label: "Forget it" | "Dismiss"; forgetsKeptPlan: boolean } {
  return offersBack ? { label: "Forget it", forgetsKeptPlan: true } : { label: "Dismiss", forgetsKeptPlan: false };
}

/** The notice after "Clear game" on game `n`, and whether it offers "Undo": not once a new draft has been entered for
 * that game (`newerDraft`), since putting the cleared one back would overwrite it. */
export function clearedNotice(n: number, newerDraft: boolean): { text: string; undo: boolean } {
  return newerDraft
    ? { text: `Game ${n}'s draft was cleared. A new draft has been entered for game ${n} since, so Undo is no longer offered.`, undo: false }
    : { text: `Game ${n}'s draft was cleared.`, undo: true };
}

/** The notice after "Undo" put game `n`'s cleared draft back. */
export function restoredNotice(n: number): string {
  return `Game ${n}'s draft is back.`;
}

const BURN_RULE: Record<RuleSet["fearless"], string> = {
  hard: "Picked champions are burned for both teams.",
  soft: "Picked champions are burned for the team that picked them.",
  off: "Standard draft: nothing is burned.",
};

/** The burned strip's sentence about the rules. The final-game sentence uses the engine's own condition, so a plan
 * stored or imported with the option set on a Bo1 or a standard draft still reads true. */
export function burnRuleNote(rules: RuleSet): string {
  return clearsFinalGame(rules) ? `${BURN_RULE[rules.fearless]} The list is cleared for game ${rules.format}.` : BURN_RULE[rules.fearless];
}

/** What is wrong with a scouting window's dates (YYYY-MM-DD, both ends included): From after To leaves no day in the
 * window. Null when they are fine: From before or equal to To (a one-day window), or either one empty. */
export function dateRangeProblem(from: string | undefined, to: string | undefined): string | null {
  if (!from || !to || from <= to) return null;
  return `From (${formatDay(from)}) is after To (${formatDay(to)}), so no game can be in the window. Change one of the dates.`;
}

/** The burned strip's screen-reader label, its text for a team with nothing yet, and whether picks are shown struck
 * through. Under a standard draft nothing is burned, so the strip lists the champions picked so far, not struck. */
export function burnStripWords(fearless: RuleSet["fearless"]): { label: string; empty: string; struck: boolean } {
  return fearless === "off"
    ? { label: "Champions picked so far", empty: "nothing picked yet", struck: false }
    : { label: "Burned champions", empty: "nothing burned yet", struck: true };
}

/** The draft pop-up's line when the search matches no champion it can offer. */
export function noMatchLine(fearless: RuleSet["fearless"], query: string): string {
  return fearless === "off"
    ? `No champion matches “${query}”. It may already be in this draft.`
    : `No free champion matches “${query}”. It may be burned or already in this draft.`;
}

/** The player-pool note on struck-through champions; null under a standard draft, where nothing is struck. */
export function poolStruckNote(fearless: RuleSet["fearless"], team: string): string | null {
  return fearless === "off" ? null : `Struck through: burned for ${team} in this series.`;
}
