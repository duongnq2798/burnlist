from burnlist.extract import extract_series
from burnlist.invariants import draft_order_deviations, fearless_violations, first_drafter, picks_match_rosters, slot_stability
from tests import feedkit as fk

A, B = "T-ALPHA", "T-BRAVO"


def record(game_id="G-1", number=1, champions=fk.CHAMPIONS, draft=None, rosters=None):
    draft = draft or fk.standard_draft(A, B, champions)
    g = fk.game(game_id, number, A, B, A, draft, rosters=rosters)
    games, _, _, _ = extract_series("S-1", [fk.full_state("S-1", [g])])
    return games[0]


def test_standard_order_has_no_deviation():
    assert draft_order_deviations(record()) == []


def test_swapped_action_reported():
    draft = fk.standard_draft(A, B, fk.CHAMPIONS)
    draft[6], draft[7] = draft[7], draft[6]  # red picks first
    assert draft_order_deviations(record(draft=draft)) == [6, 7]


def test_fearless_violation_found():
    g1 = record("G-1", 1, fk.CHAMPIONS[:20])
    second = fk.CHAMPIONS[20:40]
    g2 = record("G-2", 2, second)
    third = list(fk.CHAMPIONS[20:40])
    # The champion at index 6 is blue's first pick: reuse game 1's first pick in game 3.
    third[6] = fk.CHAMPIONS[6]
    g3 = record("G-3", 3, [c if i == 6 else f"X{i}" for i, c in enumerate(third)])

    assert fearless_violations([g1, g2, g3]) == [{"series_id": "S-1", "champion": fk.CHAMPIONS[6], "games": [1, 3]}]


def test_no_violation_for_bans_reused():
    g1 = record("G-1", 1, fk.CHAMPIONS[:20])
    reused_bans = list(fk.CHAMPIONS[20:40])
    reused_bans[0] = fk.CHAMPIONS[0]  # a ban in both games is fine
    g2 = record("G-2", 2, reused_bans)
    assert fearless_violations([g1, g2]) == []


def roster(slot0_player: str):
    others = [("P-X2", "Vi"), ("P-X3", "Azir"), ("P-X4", "Varus"), ("P-X5", "Rell")]
    return {A: [(slot0_player, "Gnar")] + others,
            B: [("P-B1", "Jayce"), ("P-B2", "Sejuani"), ("P-B3", "Orianna"), ("P-B4", "Jhin"), ("P-B5", "Leona")]}


def test_slot_stability_perfect_and_mixed():
    games = [record(f"G-{i}", 1, rosters=roster("P-A1")) for i in range(10)]
    assert slot_stability(games) == 1.0

    mixed = []
    for i in range(10):
        r = roster("P-A1")
        if i == 9:
            r[A][0], r[A][1] = ("P-X2", "Vi"), ("P-A1", "Gnar")  # P-A1 and P-X2 swap slots once
        mixed.append(record(f"G-{i}", 1, rosters=r))
    # 100 player-games; P-A1 and P-X2 are each out of their usual slot once.
    assert slot_stability(mixed) == 0.98


def test_picks_match_rosters():
    good = record()
    assert picks_match_rosters(good)
    bad = record(rosters=roster("P-A1"))
    assert not picks_match_rosters(bad)


def test_red_side_drafting_first_is_not_a_deviation():
    # Same standard pattern, but the red-side team (B) makes the "first" actions.
    draft = [(B if team == A else A, kind, champ) for team, kind, champ in fk.standard_draft(A, B, fk.CHAMPIONS)]
    game = record(draft=draft)
    assert first_drafter(game) == B
    assert draft_order_deviations(game) == []


def test_blue_side_drafting_first():
    assert first_drafter(record()) == A
