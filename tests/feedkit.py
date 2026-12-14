"""Build synthetic GRID-shaped LoL feeds for tests. Every ID here is made up."""

import json
from pathlib import Path

from compression import zstd

# A full standard draft for two made-up teams: (side, type) in tournament order.
ORDER = (
    [("blue", "ban"), ("red", "ban")] * 3
    + [("blue", "pick"), ("red", "pick"), ("red", "pick"), ("blue", "pick"), ("blue", "pick"), ("red", "pick")]
    + [("red", "ban"), ("blue", "ban")] * 2
    + [("red", "pick"), ("blue", "pick"), ("blue", "pick"), ("red", "pick")]
)

CHAMPIONS = [
    "Aatrox", "Ahri", "Akali", "Alistar", "Ambessa", "Anivia", "Annie", "Aphelios", "Ashe", "Aurora",
    "Azir", "Bard", "Braum", "Caitlyn", "Corki", "Draven", "Ezreal", "Galio", "Gnar", "Gragas",
    "Jayce", "Jhin", "K'Sante", "Kai'Sa", "Kalista", "Leona", "Lee Sin", "Lulu", "Nautilus", "Orianna",
    "Rakan", "Rell", "Renekton", "Rumble", "Sejuani", "Skarner", "Syndra", "Taliyah", "Varus", "Vi",
]


def standard_draft(blue: str, red: str, champions: list[str]) -> list[tuple[str, str, str]]:
    """Return 20 (team, type, champion) tuples in tournament order using the first 20 champions given."""
    assert len(champions) >= 20
    side_team = {"blue": blue, "red": red}
    return [(side_team[side], kind, champions[i]) for i, (side, kind) in enumerate(ORDER)]


def picks_by_team(draft: list[tuple[str, str, str]]) -> dict[str, list[str]]:
    out: dict[str, list[str]] = {}
    for team, kind, champion in draft:
        if kind == "pick":
            out.setdefault(team, []).append(champion)
    return out


def game(game_id, number, blue, red, winner, draft, rosters=None, patch="15.1", finished=True):
    """A game inside a full seriesState. rosters: {team: [(player, champion)] x5}; derived from draft if None."""
    if rosters is None:
        picks = picks_by_team(draft)
        rosters = {t: [(f"P-{t[2:]}{i + 1}", c) for i, c in enumerate(picks.get(t, []))] for t in (blue, red)}
    teams = []
    for team, side in ((blue, "blue"), (red, "red")):
        teams.append({
            "id": team,
            "name": f"Team {team[2:].title()}",
            "side": side,
            "won": winner == team,
            "players": [
                {"id": pid, "name": f"Player {pid}", "character": {"id": f"c-{champ}", "name": champ}}
                for pid, champ in rosters[team]
            ],
        })
    return {
        "id": game_id,
        "sequenceNumber": number,
        "titleVersion": {"name": patch} if patch else None,
        "finished": finished,
        "startedAt": f"2030-01-0{number}T10:00:00.000Z",
        "teams": teams,
        "draftActions": [
            {
                "id": f"draft-action-{i + 1}",
                "sequenceNumber": i + 1,
                "type": kind,
                "drafter": {"id": team, "type": "team"},
                "draftable": {"id": f"c-{champ}", "type": "character", "name": champ},
            }
            for i, (team, kind, champ) in enumerate(draft)
        ],
    }


def full_state(series_id, games, valid=True, fmt="best-of-3"):
    return {"id": series_id, "format": fmt, "valid": valid, "games": games, "teams": []}


def event(kind, series_state=None):
    actor, action, target = kind.split("-", 2)
    ev = {"id": f"ev-{kind}", "type": kind, "actor": {"type": actor}, "action": action, "target": {"type": target},
          "includesFullState": series_state is not None}
    if series_state is not None:
        ev["seriesState"] = series_state
    return ev


def session(series_id, states):
    """Events of one feed session: a start, one full state per given state, an end."""
    events = [event("grid-started-feed")]
    events += [event("series-updated-state", s) for s in states]
    events.append(event("grid-ended-feed"))
    return events


def write_feed(path: Path, sessions: list[list[dict]], series_id="S-1") -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    with zstd.open(path, "wt", encoding="utf-8") as f:
        for s in sessions:
            for seq, ev in enumerate(s, start=1):
                env = {"id": f"env-{seq}", "occurredAt": "2030-01-01T10:00:00.000Z", "seriesId": series_id,
                       "sequenceNumber": seq, "events": [ev]}
                f.write(json.dumps(env) + "\n")
    return path
