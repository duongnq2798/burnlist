import type { PlayedGame, RuleSet } from "../rules/types";
import { picksByTeam } from "./series";

interface Props {
  rules: RuleSet;
  played: PlayedGame[];
  teams: { key: string; name: string }[];
}

const RULE_TEXT: Record<RuleSet["fearless"], string> = {
  hard: "Picked champions are burned for both teams.",
  soft: "Picked champions are burned for the team that picked them.",
  off: "Standard draft: nothing is burned.",
};

/** The burned list, team by team, growing game by game. */
export function BurnStrip({ rules, played, teams }: Props) {
  const picks = picksByTeam(played);
  return (
    <section className="burn-strip" aria-label="Burned champions">
      <p className="rule-note">{RULE_TEXT[rules.fearless]}{rules.resetOnFinalGame ? ` The list is cleared for game ${rules.format}.` : ""}</p>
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
