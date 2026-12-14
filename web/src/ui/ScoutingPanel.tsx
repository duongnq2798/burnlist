import { useState } from "react";
import { championKey } from "../data/champions";
import type { Store } from "../data/store";
import { unavailable } from "../rules/engine";
import type { SeriesPlan } from "../plan/model";
import {
  banPriority, fearlessDepth, filterGames, firstPicks, latePicks, latestLineup, playerPool, remainingPool,
  type ChampionRate, type Window,
} from "../stats/scouting";
import { formatRate, formatShare, poolDetail, teamNote } from "./format";

interface Props {
  store: Store;
  plan: SeriesPlan;
  onLineup: (players: string[]) => void;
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
  // Each team keeps its own window: an event only the opponent played would leave our side empty.
  const [wins, setWins] = useState<Record<"them" | "us", Window>>({ them: {}, us: {} });
  const win = wins[who];
  const setWin = (w: Window) => setWins({ ...wins, [who]: w });
  const ref = who === "them" ? plan.them : plan.us;
  const team = ref.id;
  if (!team || !store.teams[team]) {
    return (
      <aside className="scout">
        <Switch who={who} setWho={setWho} plan={plan} />
        <p className="muted">{ref.name} has no games in the GRID data, so there is nothing to scout. The board still works.</p>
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

  const lineup = who === "them" && plan.opponentLineup.length ? plan.opponentLineup : latestLineup(store, team);
  const playersOfTeam = [...new Set(teamGames.flatMap((g) => (g.rosters[team] ?? []).map((e) => e.player)))];
  const nextGame = Math.max(0, ...plan.played.map((g) => g.number)) + 1;
  const burned = unavailable(plan.rules, plan.played, team, nextGame);
  const toggle = (list: string[] | undefined, v: string) => (list?.includes(v) ? list.filter((x) => x !== v) : [...(list ?? []), v]);

  return (
    <aside className="scout" aria-label="Scouting">
      <Switch who={who} setWho={setWho} plan={plan} />
      <details className="window">
        <summary>{games.length} games of {store.teams[team]} in the window</summary>
        <fieldset>
          <legend>Events</legend>
          {events.map((e) => (
            <label className="check" key={e}>
              <input type="checkbox" checked={win.events?.includes(e) ?? false} onChange={() => setWin({ ...win, events: toggle(win.events, e) })} />
              {e}
            </label>
          ))}
        </fieldset>
        <fieldset className="dates">
          <legend>Dates</legend>
          <label>From <input type="date" value={win.from ?? ""} onChange={(e) => setWin({ ...win, from: e.target.value || undefined })} /></label>
          <label>To <input type="date" value={win.to ?? ""} onChange={(e) => setWin({ ...win, to: e.target.value || undefined })} /></label>
        </fieldset>
        <fieldset>
          <legend>Patches</legend>
          <div className="patches">
            {patches.map((p) => (
              <label className="check" key={p}>
                <input type="checkbox" checked={win.patches?.includes(p) ?? false} onChange={() => setWin({ ...win, patches: toggle(win.patches, p) })} />
                {p}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="fine">No box ticked means every event or patch; empty dates mean no limit. Both ends are included.</p>
      </details>

      <RateList title="Bans when drafting first" verb="banned in" rows={banPriority(games, team, "first")} empty="No games drafting first in the window." />
      <RateList title="Bans when drafting second" verb="banned in" rows={banPriority(games, team, "second")} empty="No games drafting second in the window." />
      <RateList title="First pick of the draft" verb="first-picked in" rows={firstPicks(games, team)} empty="No games drafting first in the window." />

      <div className="scout-block">
        <h3>Player pools</h3>
        <p className="fine">
          Champions each player has played in the data within the window, for any team. A champion played for another team than {store.teams[team]} notes which teams, with games for each. Struck through: burned for {store.teams[team]} in this series.
          {store.build.slotStability < 0.95 && ` Players are not given roles: in the data a player sits in the same roster slot in only ${Math.round(store.build.slotStability * 100)}% of games.`}
        </p>
        {lineup.map((player, slot) => {
          const pool = playerPool(allInWindow, player);
          const left = remainingPool(pool, burned);
          const depth = new Map(fearlessDepth(allInWindow, player).map((d) => [d.champion, d.byGameNumber]));
          const late = latePicks(allInWindow, player);
          return (
            <div className="pool" key={`${slot}-${player}`}>
              <div className="pool-head">
                {who === "them" ? (
                  <select aria-label={`Opposing player ${slot + 1}`} value={player}
                    onChange={(e) => onLineup(lineup.map((p, j) => (j === slot ? e.target.value : p)))}>
                    {[...new Set([player, ...playersOfTeam])].map((p) => <option key={p} value={p}>{store.players[p] ?? p}</option>)}
                  </select>
                ) : <strong>{store.players[player] ?? player}</strong>}
                <span className="muted">{left.length} of {pool.length} champions still free</span>
              </div>
              {pool.length === 0 ? <p className="muted">No games in the window.</p> : (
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

