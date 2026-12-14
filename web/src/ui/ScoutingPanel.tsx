import { useEffect, useId, useState } from "react";
import { championKey } from "../data/champions";
import { playerIndex, type PlayerIndex } from "../data/players";
import type { Store } from "../data/store";
import { notInDataNote } from "../data/teams";
import { unavailable } from "../rules/engine";
import type { SeriesPlan } from "../plan/model";
import {
  banPriority, fearlessDepth, filterGames, firstPicks, latePicks, latestLineup, playerPool, remainingPool,
  windowBeforeSeries, type ChampionRate, type Window,
} from "../stats/scouting";
import { dateRangeProblem, formatRate, poolStruckNote, formatShare, poolDetail, replayWindow, teamNote } from "./format";
import { emptyWindowLine, windowChoiceCounts, windowChoices } from "./scoutWindow";
import { ourLineup } from "./series";

interface Props {
  store: Store;
  plan: SeriesPlan;
  onLineup: (players: string[]) => void;
}

/** One opposing lineup slot: type a name, or pick a store player from the suggestions. The entry is committed on
 * Enter, on leaving the box, or when a suggestion is picked; Escape puts the slot back. Empty text keeps the slot. */
function LineupInput({ slot, player, index, onCommit }: { slot: number; player: string; index: PlayerIndex; onCommit: (entry: string) => void }) {
  const [text, setText] = useState(index.display(player));
  useEffect(() => setText(index.display(player)), [player, index]);
  const commit = (t: string) => {
    if (t.trim() === "") { setText(index.display(player)); return; }
    const entry = index.resolve(t);
    if (entry !== player) onCommit(entry);
    else setText(index.display(entry));
  };
  return (
    <input className="lineup-input" list="store-players" aria-label={`Opposing player ${slot + 1}`} value={text} autoComplete="off"
      onChange={(e) => {
        setText(e.target.value);
        // A picked suggestion arrives as its full label.
        if (index.suggestions.some((s) => s.label === e.target.value)) commit(e.target.value);
      }}
      onBlur={() => commit(text)}
      onKeyDown={(e) => {
        if (e.key === "Enter") { e.preventDefault(); commit(text); }
        else if (e.key === "Escape") setText(index.display(player));
      }} />
  );
}

function RateList({ title, rows, verb, empty }: { title: string; rows: ChampionRate[]; verb: string; empty: string }) {
  return (
    <div className="scout-block">
      <h3>{title}</h3>
      {rows.length === 0 ? <p className="muted">{empty}</p> : (
        <table className="rates">
          <tbody>
            {rows.slice(0, 6).map((r) => (
              <tr key={r.champion} title={`${r.champion}: ${formatRate(r.rate, verb)}`}>
                <th scope="row">{r.champion}</th>
                <td className="num">{formatShare(r.rate)}</td>
                <td className="interval" aria-label={formatRate(r.rate, verb)}>
                  <span className="bar"><span className="ci" style={{ left: `${r.rate.low * 100}%`, width: `${(r.rate.high - r.rate.low) * 100}%` }} />
                    <span className="pt" style={{ left: `${(r.rate.share ?? 0) * 100}%` }} /></span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows.length > 0 && <p className="fine">Out of {rows[0]!.rate.total} games{rows[0]!.rate.small ? ", a small sample" : ""}. Bars show the share and its 95% interval.</p>}
    </div>
  );
}

export function ScoutingPanel({ store, plan, onLineup }: Props) {
  const [who, setWho] = useState<"them" | "us">("them");
  const dateProblemId = useId();
  // A replayed series starts with the window ending the day before it, for both teams: what a coach would have
  // had before that series. Any other plan starts with no limit.
  const replay = plan.replayOf ? windowBeforeSeries(store, plan.replayOf) : null;
  // Each team keeps its own window: an event only the opponent played would leave our side empty.
  const [wins, setWins] = useState<Record<"them" | "us", Window>>(() =>
    replay ? { them: { to: replay.to }, us: { to: replay.to } } : { them: {}, us: {} });
  const win = wins[who];
  const setWin = (w: Window) => setWins({ ...wins, [who]: w });
  const setEndForBoth = (to: string | undefined) => setWins({ them: { ...wins.them, to }, us: { ...wins.us, to } });
  const ref = who === "them" ? plan.them : plan.us;
  const team = ref.id;
  if (!team || !store.teams[team]) {
    const note = notInDataNote(store.teams, ref.name);
    return (
      <aside className="scout">
        <Switch who={who} setWho={setWho} plan={plan} />
        <p className="muted">{note.text}</p>
        {note.similar && <p className="muted">{note.similar}</p>}
      </aside>
    );
  }

  const teamGames = store.games.filter((g) => g.blue === team || g.red === team);
  const seriesOf = new Map(store.series.map((s) => [s.id, s]));
  const events = [...new Set(teamGames.map((g) => seriesOf.get(g.seriesId)?.event ?? ""))].filter(Boolean);
  const patches = [...new Set(teamGames.map((g) => g.patch ?? ""))].filter(Boolean)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const games = filterGames(store, win).filter((g) => g.blue === team || g.red === team);
  const allInWindow = filterGames(store, win);
  // Reversed dates keep the counts at zero, as the window really holds no game; the dates say why.
  const dateProblem = dateRangeProblem(win.from, win.to);
  const dateAria = dateProblem ? { "aria-invalid": true, "aria-describedby": dateProblemId } : {};
  // How many games each box holds with the rest of the window, and why an empty window is empty.
  const counts = windowChoiceCounts(store, team, win);
  const emptyLine = emptyWindowLine(win, store.teams[team]!, games.length);

  // Our side: in a replay, who played the series (ourLineup); the opponent: the lineup kept in the plan.
  const lineup = who === "us" ? ourLineup(store, plan) : plan.opponentLineup.length ? plan.opponentLineup : latestLineup(store, team);
  const players = playerIndex(store);
  const nextGame = Math.max(0, ...plan.played.map((g) => g.number)) + 1;
  const burned = unavailable(plan.rules, plan.played, team, nextGame);
  const struckNote = poolStruckNote(plan.rules.fearless, store.teams[team]!);
  const toggle = (list: string[] | undefined, v: string) => (list?.includes(v) ? list.filter((x) => x !== v) : [...(list ?? []), v]);

  const line = replay
    ? replayWindow(replay, win.to, teamGames.some((g) => !!g.startedAt && g.startedAt.slice(0, 10) <= replay.to), store.teams[team]!)
    : null;

  return (
    <aside className="scout" aria-label="Scouting">
      <Switch who={who} setWho={setWho} plan={plan} />
      {line && (
        // One button in one place: its label and action change with the window, so it keeps keyboard focus.
        <p className="replay-window">
          {line.text}{" "}
          <button type="button" className="quiet" onClick={() => setEndForBoth(line.nextTo)}>{line.button}</button>
        </p>
      )}
      <details className="window">
        <summary>{games.length} games of {store.teams[team]} in the window{dateProblem && ": From is after To"}</summary>
        <fieldset>
          <legend>Events</legend>
          {windowChoices(events, win.events).map((c) => (
            <label className="check" key={c.value}>
              <input type="checkbox" checked={c.checked} onChange={() => setWin({ ...win, events: toggle(win.events, c.value) })} />
              {c.value} <span className="choice-count">({counts.events.get(c.value) ?? 0})</span>{c.foreign && <span className="muted"> (no games of {store.teams[team]})</span>}
            </label>
          ))}
        </fieldset>
        <fieldset className="dates">
          <legend>Dates</legend>
          <label>From <input type="date" value={win.from ?? ""} onChange={(e) => setWin({ ...win, from: e.target.value || undefined })} {...dateAria} /></label>
          <label>To <input type="date" value={win.to ?? ""} onChange={(e) => setWin({ ...win, to: e.target.value || undefined })} {...dateAria} /></label>
          {dateProblem && <p className="date-problem" id={dateProblemId} role="alert">{dateProblem}</p>}
        </fieldset>
        <fieldset>
          <legend>Patches</legend>
          <div className="patches">
            {windowChoices(patches, win.patches).map((c) => (
              <label className="check" key={c.value}>
                <input type="checkbox" checked={c.checked} onChange={() => setWin({ ...win, patches: toggle(win.patches, c.value) })} />
                {c.value} <span className="choice-count">({counts.patches.get(c.value) ?? 0})</span>{c.foreign && <span className="muted"> (no games of {store.teams[team]})</span>}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="fine">No box ticked means every event or patch; empty dates mean no limit. Both ends are included. A game must match one ticked event, one ticked patch and the dates; the number by each box is how many games it would hold with the rest of the window.</p>
      </details>
      {emptyLine && <p className="window-empty">{emptyLine}</p>}

      <RateList title="Bans when drafting first" verb="banned in" rows={banPriority(games, team, "first")} empty="No games drafting first in the window." />
      <RateList title="Bans when drafting second" verb="banned in" rows={banPriority(games, team, "second")} empty="No games drafting second in the window." />
      <RateList title="First pick of the draft" verb="first-picked in" rows={firstPicks(games, team)} empty="No games drafting first in the window." />

      <div className="scout-block">
        <h3>Player pools</h3>
        <p className="fine">
          Champions each player has played in the data within the window, for any team. A champion played for another team than {store.teams[team]} notes which teams, with games for each.{struckNote && ` ${struckNote}`}
          {store.build.slotStability < 0.95 && ` Players are not given roles: in the data a player sits in the same roster slot in only ${Math.round(store.build.slotStability * 100)}% of games.`}
        </p>
        {lineup.map((player, slot) => {
          const pool = playerPool(allInWindow, player);
          const left = remainingPool(pool, burned);
          const depth = new Map(fearlessDepth(allInWindow, player).map((d) => [d.champion, d.byGameNumber]));
          const late = latePicks(allInWindow, player);
          return (
            <div className="pool" key={slot}>
              <div className="pool-head">
                {who === "them" ? (
                  <LineupInput slot={slot} player={player} index={players}
                    onCommit={(entry) => onLineup(lineup.map((p, j) => (j === slot ? entry : p)))} />
                ) : <strong>{store.players[player] ?? player}</strong>}
                {players.known(player) && <span className="muted">{left.length} of {pool.length} champions still free</span>}
              </div>
              {!players.known(player) ? (
                <p className="muted">{players.sharedName(player)
                  ? `More than one player in the data is called ${player}. Choose one from the suggestions.`
                  : `No games in the data for ${player}.`}</p>
              ) : pool.length === 0 ? <p className="muted">No games in the window.</p> : (
                <ul className="pool-list">
                  {pool.slice(0, 8).map((p) => {
                    const gone = burned.has(championKey(p.champion));
                    const note = teamNote(p.teams, team, (t) => store.teams[t] ?? t);
                    return (
                      <li key={p.champion} className={gone ? "gone" : undefined}>
                        {gone ? <s>{p.champion}</s> : p.champion}
                        <span className="num">{p.games}</span>
                        {note && <span className="team-note">{note}</span>}
                      </li>
                    );
                  })}
                </ul>
              )}
              {pool.length > 0 && (
                <details className="pool-detail">
                  <summary>Win rates and game numbers{pool.length > 8 ? `, top 8 of ${pool.length}` : ""}</summary>
                  <ul>
                    {pool.slice(0, 8).map((p) => (
                      <li key={p.champion}>
                        <span className="champ-name">{p.champion}</span>: {poolDetail(p.wins, depth.get(p.champion) ?? {})}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {late.length > 0 && (
                <p className="fine">In game 3 or later: {late.slice(0, 4).map((l) => `${l.champion} (${l.games})`).join(", ")}</p>
              )}
            </div>
          );
        })}
        {who === "them" && (
          <datalist id="store-players">
            {players.suggestions.map((p) => <option key={p.id} value={p.label} />)}
          </datalist>
        )}
        {who === "them" && team && (
          <button type="button" className="quiet" onClick={() => onLineup(latestLineup(store, team))}>Use their latest lineup</button>
        )}
      </div>
      <p className="fine">Counts of games played in the GRID data, not predictions.</p>
    </aside>
  );
}

function Switch({ who, setWho, plan }: { who: "them" | "us"; setWho: (w: "them" | "us") => void; plan: SeriesPlan }) {
  return (
    <div className="switch" role="group" aria-label="Team to scout">
      <button type="button" aria-pressed={who === "them"} onClick={() => setWho("them")}>{plan.them.name}</button>
      <button type="button" aria-pressed={who === "us"} onClick={() => setWho("us")}>{plan.us.name}</button>
    </div>
  );
}

