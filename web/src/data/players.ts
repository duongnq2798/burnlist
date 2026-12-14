// Matching what the user types in a lineup slot to a player in the store. A lineup entry is a store player id,
// or the typed text itself for a player the store cannot name (no pool then).
import type { Store } from "./store";

export interface PlayerSuggestion {
  id: string;
  /** "Name (Team of the latest game)", with the id added when that still matches another player. */
  label: string;
}

export interface PlayerIndex {
  /** Every player in the rosters, once, sorted by label. */
  suggestions: PlayerSuggestion[];
  /** An id when the text matches one player's id, suggestion label or display name; the trimmed text otherwise. */
  resolve: (text: string) => string;
  /** The text to show for a lineup entry: a player's label, or typed text as it is. */
  display: (entry: string) => string;
  /** Whether the entry is a player id in the store. */
  known: (entry: string) => boolean;
  /** Whether the text is the display name of more than one player. */
  sharedName: (text: string) => boolean;
}

const norm = (s: string) => s.trim().toLowerCase();
const cache = new WeakMap<Store, PlayerIndex>();

export function playerIndex(store: Store): PlayerIndex {
  const hit = cache.get(store);
  if (hit) return hit;

  // The team of each player's most recent game, by start time then game number.
  const ordered = [...store.games].sort((a, b) => (a.startedAt ?? "").localeCompare(b.startedAt ?? "") || a.number - b.number);
  const lastTeam = new Map<string, string>();
  for (const g of ordered) {
    for (const [team, roster] of Object.entries(g.rosters)) for (const e of roster) lastTeam.set(e.player, team);
  }
  const nameOf = (id: string) => store.players[id] ?? id;
  const teamName = (id: string) => store.teams[lastTeam.get(id)!] ?? lastTeam.get(id)!;

  const base = new Map([...lastTeam.keys()].map((id) => [id, `${nameOf(id)} (${teamName(id)})`]));
  const baseCount = new Map<string, number>();
  for (const l of base.values()) baseCount.set(norm(l), (baseCount.get(norm(l)) ?? 0) + 1);
  const suggestions = [...base.entries()]
    .map(([id, l]) => ({ id, label: baseCount.get(norm(l))! > 1 ? `${nameOf(id)} (${teamName(id)}, ${id})` : l }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const byId = new Map(suggestions.map((s) => [norm(s.id), s.id]));
  const byLabel = new Map(suggestions.map((s) => [norm(s.label), s.id]));
  const byName = new Map<string, string[]>();
  for (const s of suggestions) {
    const k = norm(nameOf(s.id));
    byName.set(k, [...(byName.get(k) ?? []), s.id]);
  }
  const labelOf = new Map(suggestions.map((s) => [s.id, s.label]));

  const index: PlayerIndex = {
    suggestions,
    resolve: (text) => {
      const k = norm(text);
      const named = byName.get(k);
      return byId.get(k) ?? byLabel.get(k) ?? (named?.length === 1 ? named[0]! : text.trim());
    },
    display: (entry) => labelOf.get(entry) ?? entry,
    known: (entry) => labelOf.has(entry),
    sharedName: (text) => (byName.get(norm(text))?.length ?? 0) > 1,
  };
  cache.set(store, index);
  return index;
}

/** An id when the text matches one player's name or id (ignoring case and surrounding spaces), the typed text
 * itself otherwise. */
export function resolvePlayer(store: Store, text: string): string {
  return playerIndex(store).resolve(text);
}
