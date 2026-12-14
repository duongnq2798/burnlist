import { useId, useRef, useState } from "react";
import type { Store } from "../data/store";
import { matchTeam } from "../data/teams";
import { clearsFinalGame } from "../rules/engine";
import type { RuleSet } from "../rules/types";
import { newSeries, type SeriesPlan, type TeamRef } from "../plan/model";
import { latestLineup } from "../stats/scouting";

interface Props {
  store: Store | null;
  onStart: (plan: SeriesPlan) => void;
  onCancel?: () => void;
}

function resolveTeam(store: Store | null, name: string): TeamRef {
  const trimmed = name.trim();
  const match = store ? matchTeam(store.teams, trimmed) : null;
  return match?.kind === "exact" ? { id: match.id, name: store!.teams[match.id]! } : { name: trimmed };
}

/** One team field, with a line under it (once the store is loaded and the field is not empty) saying whether the
 * name is a team in the GRID data, and offering the data names that contain it. */
function TeamField({ label, value, onChange, store }: { label: string; value: string; onChange: (v: string) => void; store: Store | null }) {
  const lineId = useId();
  const input = useRef<HTMLInputElement>(null);
  const typed = value.trim();
  const match = store && typed ? matchTeam(store.teams, typed) : null;
  const choose = (name: string) => { onChange(name); input.current?.focus(); };
  let line = null;
  if (store && match?.kind === "exact") {
    const n = store.games.filter((g) => g.blue === match.id || g.red === match.id).length;
    line = <>{store.teams[match.id]} is in the GRID data, with {n} {n === 1 ? "game" : "games"} in the store.</>;
  } else if (store && match?.kind === "close" && match.ids.length > 0) {
    line = (
      <>
        “{typed}” is not a team name in the GRID data. Teams with a similar name:{" "}
        {match.ids.map((id) => (
          <button type="button" className="quiet team-choice" key={id} onClick={() => choose(store.teams[id]!)}>{store.teams[id]}</button>
        ))}
      </>
    );
  } else if (store && match) {
    line = <>“{typed}” is not in the GRID data, so this team will have no scouting.</>;
  }
  return (
    <>
      <label>{label}<input ref={input} list="team-names" value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={store ? "pick or type a name" : "type a name"} aria-describedby={line ? lineId : undefined} /></label>
      {line && <p className="fine team-line" id={lineId}>{line}</p>}
    </>
  );
}

export function SeriesSetup({ store, onStart, onCancel }: Props) {
  const [us, setUs] = useState("");
  const [them, setThem] = useState("");
  const [format, setFormat] = useState<RuleSet["format"]>(3);
  const [fearless, setFearless] = useState<RuleSet["fearless"]>("hard");
  // The user's choice for the final-game box. It only applies while the box is enabled (Bo3 or Bo5 with Fearless
  // on); while disabled the box shows unticked and the plan gets false, and the choice shows again once enabled.
  const [reset, setReset] = useState(false);
  const resetAllowed = clearsFinalGame({ format, fearless, resetOnFinalGame: true });
  const resetOnFinalGame = reset && resetAllowed;
  const teamNames = store ? Object.values(store.teams).sort((a, b) => a.localeCompare(b)) : [];
  const ready = us.trim() !== "" && them.trim() !== "" && us.trim().toLowerCase() !== them.trim().toLowerCase();

  const start = () => {
    const usRef = resolveTeam(store, us);
    const themRef = resolveTeam(store, them);
    const plan = newSeries(usRef, themRef, { format, fearless, resetOnFinalGame });
    if (store && themRef.id) plan.opponentLineup = latestLineup(store, themRef.id);
    onStart(plan);
  };

  return (
    <form className="setup" onSubmit={(e) => { e.preventDefault(); if (ready) start(); }}>
      <h2>New series</h2>
      <datalist id="team-names">{teamNames.map((n) => <option key={n} value={n} />)}</datalist>
      <TeamField label="Our team" value={us} onChange={setUs} store={store} />
      <TeamField label="Opponent" value={them} onChange={setThem} store={store} />
      {store && <p className="fine">A team picked from the list brings its GRID games for scouting. A typed name works too, without scouting.</p>}
      <fieldset className="inline">
        <legend>Format</legend>
        {([1, 3, 5] as const).map((n) => (
          <label className="check" key={n}><input type="radio" name="format" checked={format === n} onChange={() => setFormat(n)} />Bo{n}</label>
        ))}
      </fieldset>
      <fieldset className="inline">
        <legend>Draft rule</legend>
        <label className="check"><input type="radio" name="fearless" checked={fearless === "hard"} onChange={() => setFearless("hard")} />Hard Fearless: picks burn for both teams</label>
        <label className="check"><input type="radio" name="fearless" checked={fearless === "soft"} onChange={() => setFearless("soft")} />Soft Fearless: picks burn for the team that picked</label>
        <label className="check"><input type="radio" name="fearless" checked={fearless === "off"} onChange={() => setFearless("off")} />Standard draft</label>
      </fieldset>
      <label className="check"><input type="checkbox" checked={resetOnFinalGame} onChange={(e) => setReset(e.target.checked)} disabled={!resetAllowed} />Clear the burned list for the last possible game</label>
      <div className="game-actions">
        {onCancel && <button type="button" className="quiet" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="primary" disabled={!ready}>Start series</button>
      </div>
    </form>
  );
}
