// Matching a typed team name to the store's teams. GRID team names are often sponsor names ("<team> <sponsor>"),
// so a name that is not exact is offered the data names that contain it.

export type TeamMatch =
  /** The text is a data team's name (ignoring case and surrounding spaces). */
  | { kind: "exact"; id: string }
  /** It is not; these data teams have a name containing it (by letters and digits), at most three. */
  | { kind: "close"; ids: string[] };

const MAX_CLOSE = 3;
const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** The exact match by name, or the close names: names containing the typed letters and digits, those starting
 * with them first, then alphabetical, at most three, none for fewer than two letters or digits. */
export function matchTeam(teams: Record<string, string>, text: string): TeamMatch {
  const typed = text.trim().toLowerCase();
  const exact = Object.entries(teams).find(([, name]) => name.toLowerCase() === typed);
  if (exact) return { kind: "exact", id: exact[0] };
  const q = letters(text);
  if (q.length < 2) return { kind: "close", ids: [] };
  const ids = Object.entries(teams)
    .filter(([, name]) => letters(name).includes(q))
    .sort(([, a], [, b]) => Number(!letters(a).startsWith(q)) - Number(!letters(b).startsWith(q)) || a.localeCompare(b))
    .slice(0, MAX_CLOSE)
    .map(([id]) => id);
  return { kind: "close", ids };
}

/** What the scouting panel says for a team of the plan that has no id in the store: the typed name is not a team
 * name in the data, with the data names that contain it as plain text (a team of a started series is not
 * changed here). A name that is a data team, in a plan made without the store, is not denied. */
export function notInDataNote(teams: Record<string, string>, name: string): { text: string; similar: string | null } {
  const match = matchTeam(teams, name);
  if (match.kind === "exact") {
    return { text: `${name} is a team in the GRID data, but this series was started without its data, so there is nothing to scout. The board still works.`, similar: null };
  }
  return {
    text: `${name} is not a team name in the GRID data, so there is nothing to scout. The board still works.`,
    similar: match.ids.length > 0 ? `Teams in the data with a similar name: ${match.ids.map((id) => teams[id]).join(", ")}.` : null,
  };
}
