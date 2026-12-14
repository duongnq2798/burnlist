import { useEffect, useRef, useState } from "react";
import { championKey, searchChampions } from "../data/champions";
import { pickOrdinal, STANDARD_ORDER, teamAt } from "../rules/draftOrder";
import { unavailable, validateDraft } from "../rules/engine";
import type { PlayedGame, RuleSet } from "../rules/types";

interface Props {
  rules: RuleSet;
  /** The other games of the series already played. */
  played: PlayedGame[];
  initial: PlayedGame;
  champions: string[];
  nameOf: (team: string) => string;
  onSave: (game: PlayedGame) => void;
  onCancel: () => void;
}

function slotLabel(i: number): string {
  const slot = STANDARD_ORDER[i]!;
  if (slot.type === "pick") return `Pick ${pickOrdinal(i)}`;
  return `Ban ${STANDARD_ORDER.slice(0, i + 1).filter((s) => s.type === "ban").length}`;
}

function nextEmpty(actions: (string | null)[], from: number): number {
  for (let i = from; i < actions.length; i++) if (!actions[i]) return i;
  return actions.length;
}

/** Enter a game's 20 draft actions by keyboard: type, Enter, next slot. */
export function DraftEntry({ rules, played, initial, champions, nameOf, onSave, onCancel }: Props) {
  const [actions, setActions] = useState<(string | null)[]>(initial.actions);
  const [cursor, setCursor] = useState(() => nextEmpty(initial.actions, 0));
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), [cursor]);

  const game: PlayedGame = { ...initial, actions };
  const others = played.filter((g) => g.number !== initial.number);
  const onClock = cursor < 20 ? teamAt(game, cursor) : null;
  // Search leaves out what this slot cannot take: for a pick, the picker's burned champions;
  // for a ban, the opponent's (banning something they cannot pick does nothing).
  const slotTeam = onClock === null ? null
    : STANDARD_ORDER[cursor]?.type === "ban" ? (onClock === game.first ? game.second : game.first) : onClock;
  const burned = slotTeam ? unavailable(rules, others, slotTeam, initial.number) : new Map<string, never>();
  const usedHere = new Set(actions.filter((c): c is string => !!c).map(championKey));
  const hits = searchChampions(champions, query, new Set([...usedHere, ...burned.keys()]));
  const problems = validateDraft(rules, others, game, nameOf);
  const blocking = problems.filter((p) => p.kind !== "gap");

  const fill = (champion: string | null) => {
    if (cursor >= 20) return;
    const next = actions.map((c, i) => (i === cursor ? champion : c));
    setActions(next);
    setQuery("");
    setActive(0);
    setCursor(nextEmpty(next, cursor + 1));
  };

  const back = () => {
    const prev = [...actions.keys()].filter((i) => i < cursor && actions[i]).pop();
    if (prev === undefined) return;
    setActions(actions.map((c, i) => (i === prev ? null : c)));
    setCursor(prev);
  };

  const column = (drafter: "first" | "second") => {
    const team = drafter === "first" ? game.first : game.second;
    const side = team === game.blue ? "blue" : "red";
    return (
      <div className={`draft-team side-${side}`}>
        <h3>{nameOf(team)} <span className="muted">{side} side, drafts {drafter}</span></h3>
        <ol className="draft-slots">
          {STANDARD_ORDER.map((slot, i) => slot.drafter !== drafter ? null : (
            <li key={i} className={`slot ${slot.type}${i === cursor ? " on-clock" : ""}`}>
              <button type="button" onClick={() => setCursor(i)} aria-label={`${slotLabel(i)}, action ${i + 1}`}>
                <span className="slot-n">{i + 1}</span>
                <span className="slot-kind">{slotLabel(i)}</span>
                <span className="slot-champ">{actions[i] ?? (slot.type === "ban" && i < cursor ? "no ban" : "")}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    );
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={`Draft of game ${initial.number}`}
         onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <div className="draft-entry">
        <header className="draft-head">
          <h2>Game {initial.number} draft</h2>
          <p className="muted">Type a champion and press Enter. Backspace in an empty box undoes the last slot. Click a slot to jump to it.</p>
        </header>
        <div className="draft-grid">
          {column("first")}
          <div className="draft-input">
            {cursor < 20 ? (
              <>
                <label htmlFor="draft-search">
                  {slotLabel(cursor)} for <strong>{nameOf(onClock!)}</strong>
                </label>
                <input id="draft-search" ref={input} value={query} autoComplete="off"
                  onChange={(e) => { setQuery(e.target.value); setActive(0); }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") { e.preventDefault(); if (hits[active]) fill(hits[active]!); }
                    else if (e.key === "Backspace" && query === "") { e.preventDefault(); back(); }
                    else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
                    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                  }} />
                {query.trim() !== "" && hits.length === 0 && (
                  <p className="muted">No free champion matches “{query}”. It may be burned or already in this draft.</p>
                )}
                <ul className="suggestions static" role="listbox" aria-label="Matching champions" hidden={hits.length === 0}>
                  {hits.map((c, i) => (
                    <li key={c} role="option" aria-selected={i === active} className={i === active ? "active" : undefined}
                        onMouseDown={(e) => { e.preventDefault(); fill(c); }}>{c}</li>
                  ))}
                </ul>
                {STANDARD_ORDER[cursor]!.type === "ban" && (
                  <button type="button" className="quiet" onClick={() => fill(null)}>No ban</button>
                )}
                {burned.size > 0 && (
                  <details className="burned-list">
                    <summary>{burned.size} {burned.size === 1 ? "champion is" : "champions are"} burned for {nameOf(slotTeam!)}{slotTeam !== onClock ? ", so banning them does nothing" : ""}</summary>
                    <ul>
                      {[...burned.values()].map((b) => (
                        <li key={b.champion}><s>{b.champion}</s> <span className="muted">picked by {nameOf(b.team)} in game {b.gameNumber}</span></li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            ) : (
              <p>All 20 slots are filled.</p>
            )}
            {problems.length > 0 && (
              <ul className="problems">
                {problems.map((p) => <li key={`${p.index}-${p.kind}`} className={p.kind}>Action {p.index + 1}: {p.message}</li>)}
              </ul>
            )}
          </div>
          {column("second")}
        </div>
        <footer className="draft-foot">
          <button type="button" className="quiet" onClick={onCancel}>Cancel</button>
          <button type="button" className="primary" disabled={blocking.length > 0} onClick={() => onSave(game)}>
            Save game {initial.number}
          </button>
        </footer>
      </div>
    </div>
  );
}
