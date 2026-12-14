import type { PlayedGame, RuleSet } from "../rules/types";
import { burnRuleNote, burnStripWords } from "./format";
import { picksByTeam } from "./series";

interface Props {
  rules: RuleSet;
  played: PlayedGame[];
  teams: { key: string; name: string }[];
}

/** The burned list, team by team, growing game by game; under a standard draft, the champions picked so far. */
export function BurnStrip({ rules, played, teams }: Props) {
  const picks = picksByTeam(played);
  const words = burnStripWords(rules.fearless);
  return (
    <section className="burn-strip" aria-label={words.label}>
      <p className="rule-note">{burnRuleNote(rules)}</p>
      {teams.map((t) => {
        const list = picks.get(t.key) ?? [];
        const games = [...new Set(list.map((p) => p.gameNumber))];
        return (
          <div className="burn-row" key={t.key}>
            <span className="burn-team">{t.name}</span>
            {list.length === 0 ? (
              <span className="muted">{words.empty}</span>
            ) : (
              games.map((n) => (
                <span className="burn-game" key={n}>
                  <span className="burn-gn">Game {n}</span>
                  {list.filter((p) => p.gameNumber === n).map((p) => (
                    words.struck
                      ? <s className="ember" key={p.champion}>{p.champion}</s>
                      : <span className="ember off" key={p.champion}>{p.champion}</span>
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
