import { useState } from "react";
import type { Store } from "../data/store";
import { trapTab } from "./popupFocus";

interface Props {
  store: Store;
  onPick: (seriesId: string, us: string) => void;
  onCancel: () => void;
}

/** Choose a real series from the store to replay game by game. */
export function ReplayPicker({ store, onPick, onCancel }: Props) {
  const [query, setQuery] = useState("Cloud9");
  const rows = store.series
    .map((s) => {
      const games = store.games.filter((g) => g.seriesId === s.id);
      const first = games[0];
      return first ? { s, games: games.length, a: first.blue, b: first.red } : null;
    })
    .filter((r): r is NonNullable<typeof r> => r !== null && r.games > 1)
    .filter((r) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return [store.teams[r.a], store.teams[r.b], r.s.event].some((t) => t?.toLowerCase().includes(q));
    })
    .sort((x, y) => y.s.scheduledStart.localeCompare(x.s.scheduledStart))
    .slice(0, 40);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Replay a real series" onKeyDown={(e) => { if (!trapTab(e) && e.key === "Escape") onCancel(); }}>
      <div className="replay">
        <h2>Replay a real series</h2>
        <p className="muted">Step through a series from the GRID data game by game and watch the burned list grow. Pick the side to see it from.</p>
        <input aria-label="Filter by team or event" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="team or event" autoFocus />
        <ul className="replay-list">
          {rows.map((r) => (
            <li key={r.s.id}>
              <span className="muted">{r.s.scheduledStart.slice(0, 10)} {r.s.event}, {r.games} games</span>
              <span className="replay-teams">
                <button type="button" onClick={() => onPick(r.s.id, r.a)}>as {store.teams[r.a]}</button>
                <button type="button" onClick={() => onPick(r.s.id, r.b)}>as {store.teams[r.b]}</button>
              </span>
            </li>
          ))}
          {rows.length === 0 && <li className="muted">No series with two or more games match.</li>}
        </ul>
        <div className="game-actions"><button type="button" className="quiet" onClick={onCancel}>Close</button></div>
      </div>
    </div>
  );
}
