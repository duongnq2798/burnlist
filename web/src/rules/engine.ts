import { pickOrdinal, STANDARD_ORDER, teamAt } from "./draftOrder";
import { championKey } from "./key";
import { ROLES } from "./types";
import type { Burn, DraftProblem, GamePlan, PlanConflict, PlayedGame, RuleSet } from "./types";

type Namer = (team: string) => string;
const asIs: Namer = (t) => t;

/** Whether the burned list is really cleared for the last possible game: the option is set, the series is longer
 *  than one game, and Fearless is on (under a standard draft nothing is burned to clear). */
export function clearsFinalGame(rules: RuleSet): boolean {
  return rules.resetOnFinalGame && rules.format > 1 && rules.fearless !== "off";
}

function resets(rules: RuleSet, gameNumber: number): boolean {
  return clearsFinalGame(rules) && gameNumber === rules.format;
}

/** Champions `team` cannot pick in game `gameNumber`, keyed by championKey, each with why.
 *  A ban is checked against the other team's set: banning only matters if they could still pick it.
 *  Under hard Fearless both sets are the same. */
export function unavailable(rules: RuleSet, played: PlayedGame[], team: string, gameNumber: number): Map<string, Burn> {
  const out = new Map<string, Burn>();
  if (rules.fearless === "off" || resets(rules, gameNumber)) return out;
  const earlier = played.filter((g) => g.number < gameNumber).sort((a, b) => a.number - b.number);
  for (const g of earlier) {
    g.actions.forEach((champion, i) => {
      if (!champion || STANDARD_ORDER[i]?.type !== "pick") return;
      const picker = teamAt(g, i);
      if (rules.fearless === "soft" && picker !== team) return;
      const key = championKey(champion);
      if (!out.has(key)) out.set(key, { champion, team: picker, gameNumber: g.number });
    });
  }
  return out;
}

function burnMessage(champion: string, burn: Burn, name: Namer): string {
  return `${champion} was picked by ${name(burn.team)} in game ${burn.gameNumber}`;
}

/** Problems in one game's draft: duplicates, burned champions, and empty picks before filled slots. */
export function validateDraft(rules: RuleSet, played: PlayedGame[], game: PlayedGame, name: Namer = asIs): DraftProblem[] {
  const problems: DraftProblem[] = [];
  const seen = new Map<string, number>();
  const burnedFor = new Map<string, Map<string, Burn>>();
  const lastFilled = game.actions.reduce((last, c, i) => (c ? i : last), -1);
  game.actions.forEach((champion, i) => {
    const slot = STANDARD_ORDER[i];
    if (!slot) return;
    if (!champion) {
      if (slot.type === "pick" && i < lastFilled) {
        problems.push({ index: i, kind: "gap", message: `pick ${pickOrdinal(i)} is empty but later slots are filled` });
      }
      return;
    }
    const key = championKey(champion);
    const first = seen.get(key);
    if (first !== undefined) {
      const what = STANDARD_ORDER[first]?.type === "ban" ? "banned" : "picked";
      problems.push({ index: i, kind: "duplicate", message: `${champion} is already ${what} in this game` });
      return;
    }
    seen.set(key, i);
    const actor = teamAt(game, i);
    // A pick must be free for the picker; a ban is wasted if the opponent cannot pick it anyway.
    const team = slot.type === "pick" ? actor : actor === game.first ? game.second : game.first;
    if (!burnedFor.has(team)) burnedFor.set(team, unavailable(rules, played, team, game.number));
    const burn = burnedFor.get(team)!.get(key);
    if (burn) problems.push({ index: i, kind: "unavailable", message: burnMessage(champion, burn, name) });
  });
  return problems;
}

/** Every played game checked against the games before it in the series, whatever order they were entered in.
 * Only games with problems are in the map, keyed by game number. One set of rules: validateDraft. */
export function seriesProblems(rules: RuleSet, played: PlayedGame[], name: Namer = asIs): Map<number, DraftProblem[]> {
  const out = new Map<number, DraftProblem[]>();
  for (const game of [...played].sort((a, b) => a.number - b.number)) {
    const problems = validateDraft(rules, played, game, name);
    if (problems.length > 0) out.set(game.number, problems);
  }
  return out;
}

function mainPicks(plan: GamePlan): string[] {
  return ROLES.map((r) => plan.picks[r].main).filter((c): c is string => !!c);
}

function allPicks(plan: GamePlan): string[] {
  return ROLES.flatMap((r) => [plan.picks[r].main, ...plan.picks[r].backups]).filter((c): c is string => !!c);
}

/** Conflicts in our plans for games not yet played. */
export function planConflicts(
  rules: RuleSet,
  plans: GamePlan[],
  played: PlayedGame[],
  us: string,
  them: string,
  name: Namer = asIs,
): PlanConflict[] {
  const done = new Set(played.map((g) => g.number));
  const future = plans.filter((p) => !done.has(p.gameNumber)).sort((a, b) => a.gameNumber - b.gameNumber);
  const out: PlanConflict[] = [];
  for (const plan of future) {
    const g = plan.gameNumber;
    const ours = unavailable(rules, played, us, g);
    const theirs = unavailable(rules, played, them, g);
    const check = (champion: string, burned: Map<string, Burn>) => {
      const burn = burned.get(championKey(champion));
      if (burn) out.push({ gameNumber: g, champion, kind: "burned", message: burnMessage(champion, burn, name) });
    };
    plan.bans.forEach((c) => check(c, theirs));
    allPicks(plan).forEach((c) => check(c, ours));
    if (rules.fearless === "off" || resets(rules, g)) continue;
    for (const champion of mainPicks(plan)) {
      const earlier = future.find((p) => p.gameNumber < g && mainPicks(p).some((c) => championKey(c) === championKey(champion)));
      if (earlier) {
        out.push({
          gameNumber: g,
          champion,
          kind: "planned-twice",
          message: `you planned ${champion} in games ${earlier.gameNumber} and ${g}`,
        });
      }
    }
    if (rules.fearless !== "hard") continue;
    for (const champion of allPicks(plan)) {
      const earlier = future.find(
        (p) => p.gameNumber < g && p.expectedOpponent.some((c) => championKey(c) === championKey(champion)),
      );
      if (earlier) {
        out.push({
          gameNumber: g,
          champion,
          kind: "if-they-pick",
          message: `if they pick ${champion} in game ${earlier.gameNumber}, it is gone for game ${g}`,
        });
      }
    }
  }
  return out;
}
