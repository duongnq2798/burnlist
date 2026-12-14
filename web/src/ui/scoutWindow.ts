// The scouting panel's window (events, dates, patches): when it starts fresh, and how its boxes are listed.
import { teamKey, type SeriesPlan } from "../plan/model";

/** The scouting panel's React key. The panel, with each side's window, starts fresh whenever this changes: when
 * either team changes, however the plan was replaced (New series, import, "Bring it back", a replay), or when a
 * different series is replayed (which starts at the day before that series). Editing the plan keeps it. */
export function scoutingKey(plan: SeriesPlan): string {
  return JSON.stringify([plan.replayOf ?? null, teamKey(plan.us), teamKey(plan.them)]);
}

export interface WindowChoice {
  value: string;
  checked: boolean;
  /** Chosen, but the team has no games with it: kept as a ticked box so the user sees why the window is empty, and
   * can untick it. */
  foreign: boolean;
}

/** The boxes for one kind of window value (events or patches): the team's own values in their order, then any chosen
 * value the team never played. */
export function windowChoices(teamValues: string[], chosen: string[] | undefined): WindowChoice[] {
  const own = teamValues.map((value) => ({ value, checked: chosen?.includes(value) ?? false, foreign: false }));
  const foreign = (chosen ?? []).filter((v) => !teamValues.includes(v)).map((value) => ({ value, checked: true, foreign: true }));
  return [...own, ...foreign];
}
