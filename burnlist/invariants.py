"""Checks the store build reports instead of hiding: draft order, Fearless, rosters, roster slot stability."""

from collections import Counter, defaultdict

from .extract import GameRecord

# The standard tournament draft, index 0-19: (drafting position, type). The team drafting "first" bans first.
# Which side that team is on is a separate fact: in the GRID data it is usually blue, but not always.
STANDARD_ORDER: tuple[tuple[str, str], ...] = tuple(
    [("first", "ban"), ("second", "ban")] * 3
    + [("first", "pick"), ("second", "pick"), ("second", "pick"), ("first", "pick"), ("first", "pick"), ("second", "pick")]
    + [("second", "ban"), ("first", "ban")] * 2
    + [("second", "pick"), ("first", "pick"), ("first", "pick"), ("second", "pick")]
)


def _deviations(game: GameRecord, first: str, second: str) -> list[int]:
    position = {first: "first", second: "second"}
    out = []
    for i, action in enumerate(game.draft):
        expected = STANDARD_ORDER[i] if i < len(STANDARD_ORDER) else None
        if expected != (position.get(action.team), action.type):
            out.append(i)
    return out


def first_drafter(game: GameRecord) -> str:
    """The team whose actions best fit the "first" slots of the standard order (blue on a tie)."""
    blue_first = _deviations(game, game.blue, game.red)
    red_first = _deviations(game, game.red, game.blue)
    return game.red if len(red_first) < len(blue_first) else game.blue


def draft_order_deviations(game: GameRecord) -> list[int]:
    """Indices where the drafting team or the action type differs from the standard order."""
    first = first_drafter(game)
    second = game.red if first == game.blue else game.blue
    return _deviations(game, first, second)


def fearless_violations(games: list[GameRecord]) -> list[dict]:
    """Champions picked (by any team) in more than one game of the same series."""
    seen: dict[tuple[str, str], list[int]] = defaultdict(list)
    for g in sorted(games, key=lambda r: (r.series_id, r.number)):
        for a in g.draft:
            if a.type == "pick":
                seen[(g.series_id, a.champion)].append(g.number)
    return [
        {"series_id": sid, "champion": champ, "games": numbers}
        for (sid, champ), numbers in seen.items()
        if len(numbers) > 1
    ]


def picks_match_rosters(game: GameRecord) -> bool:
    """Each team's five draft picks are the champions its five players played."""
    for team, entries in game.rosters.items():
        picked = sorted(a.champion for a in game.draft if a.type == "pick" and a.team == team)
        if picked != sorted(e.champion for e in entries):
            return False
    return True


def slot_stability(games: list[GameRecord]) -> float:
    """Share of player-games in which the player sits in their most common roster slot (0-4)."""
    slots: dict[str, Counter] = defaultdict(Counter)
    for g in games:
        for entries in g.rosters.values():
            for i, e in enumerate(entries):
                slots[e.player][i] += 1
    total = sum(sum(c.values()) for c in slots.values())
    if total == 0:
        return 0.0
    usual = sum(c.most_common(1)[0][1] for c in slots.values())
    return round(usual / total, 4)
