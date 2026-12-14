import { useEffect, useRef, useState } from "react";
import type { Store } from "../data/store";
import { trapTab } from "./popupFocus";
import { REPLAY_LIMIT, replayListNote, replayRows } from "./replayList";

interface Props {
  store: Store;
  onPick: (seriesId: string, us: string) => void;
  onCancel: () => void;
}

/** Choose a real series from the store to replay game by game. */
export function ReplayPicker({ store, onPick, onCancel }: Props) {
  const [query, setQuery] = useState("Cloud9");
  // "Show all" lifts the limit for the current filter; typing a new filter puts it back.
  const [showAll, setShowAll] = useState(false);
  const { rows, matched } = replayRows(store, query, showAll ? null : REPLAY_LIMIT);
  const note = replayListNote(matched, rows.length);
  const list = useRef<HTMLUListElement>(null);
  // After "Show all" the button is gone: focus moves to the first series it revealed.
  const [revealFrom, setRevealFrom] = useState<number | null>(null);
  useEffect(() => {
    if (revealFrom === null) return;
    list.current?.querySelectorAll<HTMLElement>("li")[revealFrom]?.querySelector("button")?.focus();
    setRevealFrom(null);
  }, [revealFrom]);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Replay a real series" onKeyDown={(e) => { if (!trapTab(e) && e.key === "Escape") onCancel(); }}>
      <div className="replay">
        <h2>Replay a real series</h2>
        <p className="muted">Step through a series from the GRID data game by game and watch the burned list grow. Pick the side to see it from.</p>
        <input aria-label="Filter by team or event" value={query} onChange={(e) => { setQuery(e.target.value); setShowAll(false); }}
          placeholder="team or event" autoFocus aria-describedby={note ? "replay-count" : undefined} />
        {note && (
          <p className="fine" id="replay-count">
            {note}{" "}
            <button type="button" className="quiet" onClick={() => { setShowAll(true); setRevealFrom(rows.length); }}>Show all {matched}</button>
          </p>
        )}
        <ul className="replay-list" ref={list}>
          {rows.map((r) => (
            <li key={r.seriesId}>
              <span className="muted">{r.date} {r.event}, {r.games} games</span>
              <span className="replay-teams">
                <button type="button" onClick={() => onPick(r.seriesId, r.a)}>as {store.teams[r.a]}</button>
                <button type="button" onClick={() => onPick(r.seriesId, r.b)}>as {store.teams[r.b]}</button>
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
