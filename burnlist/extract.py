"""Turn a series' final states into game records: sides, winner, patch, the 20-action draft and the rosters."""

from dataclasses import dataclass, field
from typing import Literal


@dataclass(frozen=True)
class DraftAction:
    seq: int
    type: Literal["ban", "pick"]
    team: str
    champion: str


@dataclass(frozen=True)
class RosterEntry:
    player: str
    champion: str


@dataclass
class GameRecord:
    id: str
    series_id: str
    number: int
    patch: str | None
    started_at: str | None
    blue: str
    red: str
    winner: str | None
    draft: list[DraftAction] = field(default_factory=list)
    rosters: dict[str, list[RosterEntry]] = field(default_factory=dict)


@dataclass(frozen=True)
class Skip:
    series_id: str
    game_id: str | None
    reason: str


def _game_record(series_id: str, g: dict) -> GameRecord:
    sides = {t.get("side"): t for t in g.get("teams", [])}
    blue, red = sides.get("blue", {}), sides.get("red", {})
    winner = next((t["id"] for t in g.get("teams", []) if t.get("won")), None)
    actions = sorted(g.get("draftActions") or [], key=lambda a: a.get("sequenceNumber", 0))
    draft = [
        DraftAction(
            seq=a.get("sequenceNumber", i + 1),
            type=a["type"],
            team=a["drafter"]["id"],
            champion=a["draftable"]["name"],
        )
        for i, a in enumerate(actions)
    ]
    rosters = {
        t["id"]: [
            RosterEntry(p["id"], (p.get("character") or {})["name"])
            for p in t.get("players", [])
            if (p.get("character") or {}).get("name")  # substitutes listed without a champion are not in the game
        ]
        for t in g.get("teams", [])
    }
    version = g.get("titleVersion") or {}
    return GameRecord(
        id=g["id"],
        series_id=series_id,
        number=int(g.get("sequenceNumber") or 0),
        patch=version.get("name") or None,
        started_at=g.get("startedAt"),
        blue=blue.get("id", ""),
        red=red.get("id", ""),
        winner=winner,
        draft=draft,
        rosters=rosters,
    )


def _action_complete(a) -> bool:
    """A draft action names the team that made it and the champion it took."""
    if not isinstance(a, dict):
        return False
    drafter, draftable = a.get("drafter"), a.get("draftable")
    return isinstance(drafter, dict) and bool(drafter.get("id")) and isinstance(draftable, dict) and bool(draftable.get("name"))


ROLLED_BACK = "rolled back in a later session"


def extract_series(
    series_id: str, states: list[dict]
) -> tuple[list[GameRecord], list[Skip], dict[str, str], dict[str, str]]:
    """Games from every valid session (a later session overrides an earlier one for the same game id),
    the skips with their reasons, and the team and player names seen.

    A game finished in one valid session and shown as not finished in a later valid one was rolled back and is
    dropped. A game absent from a later session is kept. Invalid sessions never override or drop anything.

    Every skip is one game, at most once per game id: the reason from the latest valid session that showed it,
    else "session invalid". An invalid session with no games at all gives one skip with game id None.
    """
    by_id: dict[str, GameRecord] = {}
    order: list[str] = []
    from_valid: dict[str | None, str] = {}
    from_invalid: dict[str | None, str] = {}
    seen: list[str | None] = []  # skipped game ids in order of first appearance
    teams: dict[str, str] = {}
    players: dict[str, str] = {}

    def note(table: dict[str | None, str], game_id: str | None, reason: str) -> None:
        if game_id not in from_valid and game_id not in from_invalid:
            seen.append(game_id)
        if not (reason == "game not finished" and table.get(game_id) == ROLLED_BACK):
            table[game_id] = reason

    for state in states:
        if not state.get("valid", False):
            invalid_games = state.get("games") or []
            if not invalid_games:
                note(from_invalid, None, "session invalid")
            for g in invalid_games:
                note(from_invalid, g.get("id"), "session invalid")
            continue
        for g in state.get("games") or []:
            for t in g.get("teams", []):
                if t.get("name"):
                    teams[t["id"]] = t["name"]
                for p in t.get("players", []):
                    if p.get("name"):
                        players[p["id"]] = p["name"]
            if not g.get("finished"):
                if g.get("id") in by_id:
                    # Finished in an earlier session, not finished in this later valid one: rolled back.
                    del by_id[g["id"]]
                    order.remove(g["id"])
                    note(from_valid, g["id"], ROLLED_BACK)
                else:
                    note(from_valid, g.get("id"), "game not finished")
                continue
            n = len(g.get("draftActions") or [])
            if n != 20:
                note(from_valid, g.get("id"), f"draft has {n} actions")
                continue
            if not all(_action_complete(x) for x in g["draftActions"]):
                note(from_valid, g.get("id"), "draft action missing a team or champion")
                continue
            record = _game_record(series_id, g)
            if record.id not in by_id:
                order.append(record.id)
            by_id[record.id] = record
    games = sorted((by_id[i] for i in order), key=lambda r: r.number)
    skips = [
        Skip(series_id, gid, from_valid.get(gid) or from_invalid[gid])
        for gid in seen
        if gid is None or gid not in by_id
    ]
    return games, skips, teams, players
