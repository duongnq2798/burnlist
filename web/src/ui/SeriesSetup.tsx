import { useState } from "react";
import type { Store } from "../data/store";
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
  const id = store && Object.entries(store.teams).find(([, n]) => n.toLowerCase() === trimmed.toLowerCase())?.[0];
  return id ? { id, name: store!.teams[id]! } : { name: trimmed };
}

export function SeriesSetup({ store, onStart, onCancel }: Props) {
  const [us, setUs] = useState("");
  const [them, setThem] = useState("");
  const [format, setFormat] = useState<RuleSet["format"]>(3);
  const [fearless, setFearless] = useState<RuleSet["fearless"]>("hard");
  const [reset, setReset] = useState(false);
  const teamNames = store ? Object.values(store.teams).sort((a, b) => a.localeCompare(b)) : [];
  const ready = us.trim() !== "" && them.trim() !== "" && us.trim().toLowerCase() !== them.trim().toLowerCase();

  const start = () => {
    const usRef = resolveTeam(store, us);
    const themRef = resolveTeam(store, them);
    const plan = newSeries(usRef, themRef, { format, fearless, resetOnFinalGame: reset });
    if (store && themRef.id) plan.opponentLineup = latestLineup(store, themRef.id);
    onStart(plan);
  };

  return (
    <form className="setup" onSubmit={(e) => { e.preventDefault(); if (ready) start(); }}>
      <h2>New series</h2>
      <datalist id="team-names">{teamNames.map((n) => <option key={n} value={n} />)}</datalist>
      <label>Our team<input list="team-names" value={us} onChange={(e) => setUs(e.target.value)} placeholder={store ? "pick or type a name" : "type a name"} /></label>
      <label>Opponent<input list="team-names" value={them} onChange={(e) => setThem(e.target.value)} placeholder={store ? "pick or type a name" : "type a name"} /></label>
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
      <label className="check"><input type="checkbox" checked={reset} onChange={(e) => setReset(e.target.checked)} disabled={format === 1 || fearless === "off"} />Clear the burned list for the last possible game</label>
      <div className="game-actions">
        {onCancel && <button type="button" className="quiet" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="primary" disabled={!ready}>Start series</button>
      </div>
    </form>
  );
}
