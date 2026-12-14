import { pickOrdinal, STANDARD_ORDER, teamAt } from "./draftOrder";
import { championKey } from "./key";
import { ROLES } from "./types";
import type { Burn, DraftProblem, GamePlan, PlanConflict, PlayedGame, RuleSet } from "./types";

type Namer = (team: string) => string;
const asIs: Namer = (t) => t;

function resets(rules: RuleSet, gameNumber: number): boolean {
  return rules.resetOnFinalGame && rules.format > 1 && gameNumber === rules.format;
}

/** Champions `team` cannot pick (or ban) in game `gameNumber`, keyed by championKey, each with why. */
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
    const team = teamAt(game, i);
    if (!burnedFor.has(team)) burnedFor.set(team, unavailable(rules, played, team, game.number));
    const burn = burnedFor.get(team)!.get(key);
    if (burn) problems.push({ index: i, kind: "unavailable", message: burnMessage(champion, burn, name) });
  });
  return problems;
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
  _them: string,
  name: Namer = asIs,
): PlanConflict[] {
  const done = new Set(played.map((g) => g.number));
  const future = plans.filter((p) => !done.has(p.gameNumber)).sort((a, b) => a.gameNumber - b.gameNumber);
  const out: PlanConflict[] = [];
  for (const plan of future) {
    const g = plan.gameNumber;
    const burned = unavailable(rules, played, us, g);
    for (const champion of [...plan.bans, ...allPicks(plan)]) {
      const burn = burned.get(championKey(champion));
      if (burn) out.push({ gameNumber: g, champion, kind: "burned", message: burnMessage(champion, burn, name) });
    }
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
