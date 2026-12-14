// The scouting panel's window (events, dates, patches): when it starts fresh, and how its boxes are listed.
import type { Store } from "../data/store";
import { teamKey, type SeriesPlan } from "../plan/model";
import { filterGames, type Window } from "../stats/scouting";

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

/** For each event and patch box, how many of `team`'s games it holds with the rest of the window: an event counts
 * the team's games of that event that match the ticked patches and the dates, a patch those that match the ticked
 * events and the dates (a game must match one ticked event, one ticked patch and the dates). Every value the team
 * played, and every ticked value, is listed, with 0 where none. `inWindow`: the team's games in the window as set. */
export function windowChoiceCounts(store: Store, team: string, win: Window): {
  events: Map<string, number>;
  patches: Map<string, number>;
  inWindow: number;
} {
  const ofTeam = (w: Window) => filterGames(store, w).filter((g) => g.blue === team || g.red === team);
  const eventOf = new Map(store.series.map((s) => [s.id, s.event]));
  const teamGames = ofTeam({});
  const zeroed = (values: string[], ticked: string[] | undefined) =>
    new Map([...values, ...(ticked ?? [])].filter(Boolean).map((v) => [v, 0] as [string, number]));
  const events = zeroed(teamGames.map((g) => eventOf.get(g.seriesId) ?? ""), win.events);
  const patches = zeroed(teamGames.map((g) => g.patch ?? ""), win.patches);
  for (const g of ofTeam({ ...win, events: undefined })) {
    const e = eventOf.get(g.seriesId);
    if (e) events.set(e, (events.get(e) ?? 0) + 1);
  }
  for (const g of ofTeam({ ...win, patches: undefined })) {
    if (g.patch) patches.set(g.patch, (patches.get(g.patch) ?? 0) + 1);
  }
  return { events, patches, inWindow: ofTeam(win).length };
}

/** The line when the window holds none of the team's games although its events, patches or dates are set: what is
 * set does not meet. Null when it holds games, when nothing is set, or when From is after To (that has its own line). */
export function emptyWindowLine(win: Window, teamName: string, inWindow: number): string | null {
  if (inWindow > 0 || (win.from && win.to && win.from > win.to)) return null;
  const set = [win.events?.length ? "events" : null, win.patches?.length ? "patches" : null, win.from || win.to ? "dates" : null]
    .filter((x): x is string => x !== null);
  if (set.length === 0) return null;
  const ticked = set.filter((s) => s !== "dates");
  const what = ticked.length === 0 ? "the dates"
    : `the ticked ${set.join(", ").replace(/, ([^,]*)$/, " and $1")}${set.length > 1 ? " together" : ""}`;
  return `No game of ${teamName} matches ${what}. The number by each box is how many games it would hold with the rest of the window.`;
}
