import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { championKey, searchChampions } from "../data/champions";
import { pickOrdinal, STANDARD_ORDER, teamAt } from "../rules/draftOrder";
import { unavailable, validateDraft } from "../rules/engine";
import type { PlayedGame, RuleSet } from "../rules/types";
import { fillSlot, focusTarget, isComplete, laterGameWarnings, isDirty, jumpTo, openEntry, overlayKey, saveBlocker, stepBack } from "./draftFlow";
import { trapTab } from "./popupFocus";
import { comboboxAria, optionId } from "./combobox";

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

/** Enter a game's 20 draft actions by keyboard: type, Enter, next slot. */
export function DraftEntry({ rules, played, initial, champions, nameOf, onSave, onCancel }: Props) {
  const [entry, setEntry] = useState(() => openEntry(initial.actions));
  const { actions, noBan, cursor } = entry;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const [confirming, setConfirming] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  // One rule for focus (focusTarget): on open, after every slot change, and when the discard question
  // opens or closes. Depends on `entry`, not only `cursor`, so clicking the slot already on the clock
  // still returns focus to the search box.
  useEffect(() => {
    const target = focusTarget({ cursor, confirming });
    (target === "search" ? input : target === "keep" ? keep : dialog).current?.focus();
  }, [entry, confirming]);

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
  const blocker = saveBlocker(actions, blocking.length);
  const dirty = isDirty(initial.actions, actions);
  // Saving this game may give a later played game a problem; say so, but do not block the save.
  const later = laterGameWarnings(rules, played, game, nameOf);

  const fill = (champion: string | null) => {
    setEntry(fillSlot(entry, champion));
    setQuery("");
    setActive(0);
  };
  const back = () => setEntry(stepBack(entry));
  const save = () => { if (blocker === null) onSave(game); };
  const requestClose = () => (dirty ? setConfirming(true) : onCancel());

  const onOverlayKey = (e: KeyboardEvent<HTMLDivElement>) => {
    // The pop-up is modal: Tab wraps round inside it.
    if (trapTab(e)) return;
    // Enter on a button presses that button, and the search box handles its own Enter.
    if (e.key === "Enter" && (e.defaultPrevented || (e.target as HTMLElement).tagName === "BUTTON")) return;
    const outcome = overlayKey(e.key, { complete: isComplete(entry), blocker, dirty, confirming });
    if (outcome === "none") return;
    e.preventDefault();
    if (outcome === "save") save();
    else if (outcome === "close") onCancel();
    else if (outcome === "ask") setConfirming(true);
    else setConfirming(false);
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
              <button type="button" onClick={() => setEntry(jumpTo(entry, i))} aria-label={`${slotLabel(i)}, action ${i + 1}`}>
                <span className="slot-n">{i + 1}</span>
                <span className="slot-kind">{slotLabel(i)}</span>
                <span className="slot-champ">{actions[i] ?? (noBan[i] ? "no ban" : "")}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    );
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={`Draft of game ${initial.number}`}
         ref={dialog} tabIndex={-1} onKeyDown={onOverlayKey}>
      <div className="draft-entry">
        <header className="draft-head">
          <h2>Game {initial.number} draft</h2>
          <p className="muted">Type a champion and press Enter. Backspace in an empty box undoes the last slot. Click a slot to jump to it. With every slot set, Enter saves.</p>
        </header>
        <div className="draft-grid">
          {column("first")}
          <div className="draft-input">
            {cursor < 20 ? (
              <>
                <label htmlFor="draft-search">
                  {slotLabel(cursor)} for <strong>{nameOf(onClock!)}</strong>
                </label>
                <input id="draft-search" ref={input} value={query} autoComplete="off" {...comboboxAria(listId, hits.length, active)}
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
                <ul className="suggestions static" id={listId} role="listbox" aria-label="Matching champions" hidden={hits.length === 0}>
                  {hits.map((c, i) => (
                    <li key={c} id={optionId(listId, i)} role="option" aria-selected={i === active} className={i === active ? "active" : undefined}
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
              <p>All 20 slots are set.{blocker === null ? " Press Enter to save." : ""}</p>
            )}
            {problems.length > 0 && (
              <ul className="problems">
                {problems.map((p) => <li key={`${p.index}-${p.kind}`} className={p.kind}>Action {p.index + 1}: {p.message}</li>)}
              </ul>
            )}
            {later.length > 0 && (
              <ul className="problems later" aria-label="Problems saving would give later games">
                {later.map((w) => <li key={w}>{w}</li>)}
              </ul>
            )}
          </div>
          {column("second")}
        </div>
        {confirming ? (
          <footer className="draft-foot confirm" role="alertdialog" aria-label="Discard changes">
            <span>Discard the changes to game {initial.number}?</span>
            <button type="button" className="quiet" ref={keep} onClick={() => setConfirming(false)}>Keep editing</button>
            <button type="button" className="primary" onClick={onCancel}>Discard</button>
          </footer>
        ) : (
          <footer className="draft-foot">
            <button type="button" className="quiet" onClick={requestClose}>Cancel</button>
            {blocker !== null && <span className="save-blocker" id="save-blocker">{blocker}</span>}
            <button type="button" className="primary" disabled={blocker !== null} onClick={save}
                    aria-describedby={blocker !== null ? "save-blocker" : undefined}>
              Save game {initial.number}
            </button>
          </footer>
        )}
      </div>
    </div>
  );
}
