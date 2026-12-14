import { pickOrdinal, STANDARD_ORDER, teamAt } from "../rules/draftOrder";
import { planConflicts, seriesProblems, unavailable } from "../rules/engine";
import { ROLES } from "../rules/types";
import type { GamePlan, PlayedGame, Role, Side } from "../rules/types";
import { teamKey, type SeriesPlan } from "../plan/model";
import { ChampionChips, ChampionPicker } from "./ChampionPicker";
import { gameLinks } from "./gameLinks";
import { planSummary } from "./planSummary";

interface Props {
  plan: SeriesPlan;
  champions: string[];
  nameOf: (team: string) => string;
  onChange: (plan: SeriesPlan) => void;
  onEnterDraft: (gameNumber: number) => void;
  /** "Clear game" on a played game: the app takes it out of the plan and offers Undo. */
  onClearGame: (gameNumber: number) => void;
  /** Next game of a replayed series, if any. */
  nextReplay?: number | null;
  onReplayNext?: () => void;
}

const ROLE_LABEL: Record<Role, string> = { top: "Top", jungle: "Jungle", mid: "Mid", bot: "Bot", support: "Support" };

function PlayedDraft({ game, nameOf }: { game: PlayedGame; nameOf: (t: string) => string }) {
  const teams = [game.first, game.second];
  return (
    <div className="played">
      {teams.map((team) => {
        const side: Side = team === game.blue ? "blue" : "red";
        const picks = game.actions.flatMap((c, i) => (c && STANDARD_ORDER[i]!.type === "pick" && teamAt(game, i) === team ? [{ c, i }] : []));
        const bans = game.actions.flatMap((c, i) => (STANDARD_ORDER[i]!.type === "ban" && teamAt(game, i) === team ? [c] : []));
        return (
          <div className={`played-team side-${side}`} key={team}>
            <h4>{nameOf(team)} <span className="muted">{side}{team === game.first ? ", first" : ""}</span></h4>
            <ol className="played-picks">
              {picks.map(({ c, i }) => <li key={i}><span className="slot-n">P{pickOrdinal(i)}</span> {c}</li>)}
            </ol>
            <p className="played-bans"><span className="muted">Bans</span> {bans.map((b) => b ?? "none").join(", ")}</p>
          </div>
        );
      })}
    </div>
  );
}

/** The coach's plan for a game already played, for reading next to what was played: only the parts that hold
 * something, and nothing when the plan is empty. */
function PlannedGame({ game, them }: { game: GamePlan; them: string }) {
  const s = planSummary(game);
  if (!s) return null;
  return (
    <section className="plan-block planned" aria-label={`Our plan for game ${game.gameNumber}`}>
      <h3>Our plan</h3>
      <dl className="planned-list">
        {s.bans.length > 0 && <div><dt>Bans</dt><dd>{s.bans.join(", ")}</dd></div>}
        {s.picks.map((p) => (
          <div key={p.role}>
            <dt>{ROLE_LABEL[p.role]}</dt>
            <dd>{p.main ?? "no main pick"}{p.backups.length > 0 && <span className="muted">, backups {p.backups.join(", ")}</span>}</dd>
          </div>
        ))}
        {s.expected.length > 0 && <div><dt>Expected from {them}</dt><dd>{s.expected.join(", ")}</dd></div>}
      </dl>
      {s.notes && <p className="planned-notes">{s.notes}</p>}
    </section>
  );
}

export function PlanBoard({ plan, champions, nameOf, onChange, onEnterDraft, onClearGame, nextReplay, onReplayNext }: Props) {
  const us = teamKey(plan.us);
  const them = teamKey(plan.them);
  const conflicts = planConflicts(plan.rules, plan.games, plan.played, us, them, nameOf);
  // Played games checked against the games before them, whatever order they were entered or edited in.
  const playedProblems = seriesProblems(plan.rules, plan.played, nameOf);

  const setGame = (n: number, change: Partial<GamePlan>) =>
    onChange({ ...plan, games: plan.games.map((g) => (g.gameNumber === n ? { ...g, ...change } : g)) });
  const setRole = (g: GamePlan, role: Role, main: string | null, backups?: string[]) =>
    setGame(g.gameNumber, { picks: { ...g.picks, [role]: { main, backups: backups ?? g.picks[role].backups } } });
  const setSide = (i: number, side: Side) => onChange({ ...plan, ourSides: plan.ourSides.map((s, j) => (j === i ? side : s)) });
  const setFirst = (i: number, first: boolean) => onChange({ ...plan, weDraftFirst: plan.weDraftFirst.map((s, j) => (j === i ? first : s)) });

  const links = gameLinks(plan);

  return (
    // A Bo5 wraps its columns into rows (see .board.wrap), so every game is reachable without a sideways scrollbar.
    <section className={plan.games.length > 3 ? "board wrap" : "board"} aria-label="Series plan">
      {links.length > 0 && (
        // Games 4 and 5 start below the first screen: one button per game puts focus on that game's column heading,
        // which also scrolls it into view.
        <nav className="game-jump" aria-label="Go to a game">
          {links.map((l) => (
            <button type="button" className="quiet" key={l.gameNumber}
              onClick={() => document.querySelector<HTMLElement>(`[data-game-heading="${l.gameNumber}"]`)?.focus()}>{l.label}</button>
          ))}
        </nav>
      )}
      {plan.games.map((g, i) => {
        const played = plan.played.find((p) => p.number === g.gameNumber);
        const burned = unavailable(plan.rules, plan.played, us, g.gameNumber);
        const mine = conflicts.filter((c) => c.gameNumber === g.gameNumber);
        const problems = playedProblems.get(g.gameNumber) ?? [];
        const side = plan.ourSides[i] ?? "blue";
        return (
          <article className={`game-col${played ? " is-played" : ""}`} key={g.gameNumber} aria-label={`Game ${g.gameNumber}`}>
            <header className="game-head">
              <h2 tabIndex={-1} data-game-heading={g.gameNumber}>Game {g.gameNumber}</h2>
              {played ? (
                <span className="muted">{played.source === "replay" ? "from GRID data" : "entered"}</span>
              ) : (
                <span className="game-setup">
                  <select aria-label={`Our side in game ${g.gameNumber}`} value={side} onChange={(e) => setSide(i, e.target.value as Side)}>
                    <option value="blue">we are blue</option>
                    <option value="red">we are red</option>
                  </select>
                  <label className="check">
                    <input type="checkbox" checked={plan.weDraftFirst[i] ?? true} onChange={(e) => setFirst(i, e.target.checked)} />
                    we draft first
                  </label>
                </span>
              )}
            </header>

            {played ? (
              <>
                <PlayedDraft game={played} nameOf={nameOf} />
                {problems.length > 0 && (
                  <ul className="problems played-problems" aria-label={`Problems in game ${g.gameNumber}`}>
                    {problems.map((p) => <li key={`${p.index}-${p.kind}`} className={p.kind}>Action {p.index + 1}: {p.message}</li>)}
                  </ul>
                )}
                <PlannedGame game={g} them={plan.them.name} />
                <div className="game-actions">
                  <button type="button" onClick={() => onEnterDraft(g.gameNumber)}>Edit draft</button>
                  <button type="button" className="quiet" onClick={() => onClearGame(g.gameNumber)}>Clear game</button>
                </div>
              </>
            ) : (
              <>
                {mine.length > 0 && (
                  <ul className="conflicts" aria-label={`Conflicts in game ${g.gameNumber}`}>
                    {mine.map((c, k) => <li key={k} className={c.kind}>{c.message}</li>)}
                  </ul>
                )}
                <div className="plan-block">
                  <h3>Our bans</h3>
                  <ChampionChips label={`game ${g.gameNumber} ban`} values={g.bans} champions={champions} burned={burned} nameOf={nameOf}
                    onChange={(bans) => setGame(g.gameNumber, { bans })} />
                </div>
                <div className="plan-block">
                  <h3>Our picks</h3>
                  <dl className="roles">
                    {ROLES.map((role) => (
                      <div className="role-row" key={role}>
                        <dt>{ROLE_LABEL[role]}</dt>
                        <dd>
                          <ChampionPicker label={`game ${g.gameNumber} ${role} pick`} value={g.picks[role].main} champions={champions}
                            burned={burned} nameOf={nameOf} placeholder="main" onChange={(c) => setRole(g, role, c)} />
                          <ChampionChips label={`game ${g.gameNumber} ${role} backup`} values={g.picks[role].backups} max={3}
                            champions={champions} burned={burned} nameOf={nameOf}
                            onChange={(b) => setRole(g, role, g.picks[role].main, b)} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="plan-block expected">
                  <h3>Expected from {plan.them.name}</h3>
                  <ChampionChips label={`game ${g.gameNumber} expected opponent pick`} values={g.expectedOpponent}
                    champions={champions} burned={unavailable(plan.rules, plan.played, them, g.gameNumber)} nameOf={nameOf}
                    onChange={(expectedOpponent) => setGame(g.gameNumber, { expectedOpponent })} />
                </div>
                <textarea aria-label={`Notes for game ${g.gameNumber}`} placeholder="Notes" value={g.notes}
                  onChange={(e) => setGame(g.gameNumber, { notes: e.target.value })} />
                <div className="game-actions">
                  {nextReplay === g.gameNumber && onReplayNext ? (
                    <button type="button" className="primary" onClick={onReplayNext}>Show the real game {g.gameNumber}</button>
                  ) : (
                    <button type="button" className="primary" data-enter-draft={g.gameNumber} onClick={() => onEnterDraft(g.gameNumber)}>Enter game {g.gameNumber} draft</button>
                  )}
                </div>
              </>
            )}
          </article>
        );
      })}
    </section>
  );
}
