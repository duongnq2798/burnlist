import type { PlayedGame, RuleSet } from "../rules/types";
import { burnRuleNote } from "./format";
import { picksByTeam } from "./series";

interface Props {
  rules: RuleSet;
  played: PlayedGame[];
  teams: { key: string; name: string }[];
}

/** The burned list, team by team, growing game by game. */
export function BurnStrip({ rules, played, teams }: Props) {
  const picks = picksByTeam(played);
  return (
    <section className="burn-strip" aria-label="Burned champions">
      <p className="rule-note">{burnRuleNote(rules)}</p>
      {teams.map((t) => {
        const list = picks.get(t.key) ?? [];
        const games = [...new Set(list.map((p) => p.gameNumber))];
        return (
          <div className="burn-row" key={t.key}>
            <span className="burn-team">{t.name}</span>
            {list.length === 0 ? (
              <span className="muted">nothing burned yet</span>
            ) : (
              games.map((n) => (
                <span className="burn-game" key={n}>
                  <span className="burn-gn">Game {n}</span>
                  {list.filter((p) => p.gameNumber === n).map((p) => (
                    <s className={rules.fearless === "off" ? "ember off" : "ember"} key={p.champion}>{p.champion}</s>
                  ))}
                </span>
              ))
            )}
          </div>
        );
      })}
    </section>
  );
}
