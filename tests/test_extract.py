from burnlist.extract import DraftAction, RosterEntry, Skip, extract_series
from tests import feedkit as fk

A, B = "T-ALPHA", "T-BRAVO"


def one_game(game_id="G-1", number=1, winner=B, champions=fk.CHAMPIONS, **kw):
    draft = fk.standard_draft(A, B, champions)
    return fk.game(game_id, number, A, B, winner, draft, **kw)


def test_extract_reads_draft_sides_winner_patch():
    rosters = {
        A: [("P-A1", "K'Sante"), ("P-A2", "Vi"), ("P-A3", "Azir"), ("P-A4", "Varus"), ("P-A5", "Rell")],
        B: [("P-B1", "Gnar"), ("P-B2", "Sejuani"), ("P-B3", "Orianna"), ("P-B4", "Jhin"), ("P-B5", "Leona")],
    }
    state = fk.full_state("S-1", [one_game(rosters=rosters)])

    games, skips, teams, players = extract_series("S-1", [state])

    assert skips == []
    g = games[0]
    assert (g.id, g.series_id, g.number, g.patch) == ("G-1", "S-1", 1, "15.1")
    assert (g.blue, g.red, g.winner) == (A, B, B)
    assert len(g.draft) == 20
    assert g.draft[0] == DraftAction(1, "ban", A, fk.CHAMPIONS[0])
    assert g.draft[6] == DraftAction(7, "pick", A, fk.CHAMPIONS[6])
    assert g.rosters[A][0] == RosterEntry("P-A1", "K'Sante")
    assert teams[A] == "Team Alpha"
    assert players["P-B3"] == "Player P-B3"


def test_draft_sorted_by_sequence_number():
    g = one_game()
    g["draftActions"].reverse()
    games, _, _, _ = extract_series("S-1", [fk.full_state("S-1", [g])])
    assert [a.seq for a in games[0].draft] == list(range(1, 21))


def test_extract_skips_invalid_session_and_short_draft():
    short = one_game("G-2", 2)
    short["draftActions"] = short["draftActions"][:18]
    invalid = fk.full_state("S-1", [one_game("G-1", 1)], valid=False)
    valid = fk.full_state("S-1", [short])

    games, skips, _, _ = extract_series("S-1", [invalid, valid])

    assert games == []
    assert skips == [Skip("S-1", "G-1", "session invalid"), Skip("S-1", "G-2", "draft has 18 actions")]


def test_unfinished_game_skipped():
    state = fk.full_state("S-1", [one_game(finished=False)])
    games, skips, _, _ = extract_series("S-1", [state])
    assert games == []
    assert skips == [Skip("S-1", "G-1", "game not finished")]


def test_later_valid_session_wins_for_same_game():
    first = fk.full_state("S-1", [one_game(winner=A)])
    second = fk.full_state("S-1", [one_game(winner=B)])
    games, _, _, _ = extract_series("S-1", [first, second])
    assert len(games) == 1 and games[0].winner == B


def test_missing_patch_is_none():
    state = fk.full_state("S-1", [one_game(patch=None)])
    games, _, _, _ = extract_series("S-1", [state])
    assert games[0].patch is None


def test_skip_dropped_when_later_session_keeps_the_game():
    first = fk.full_state("S-1", [one_game(finished=False)])
    second = fk.full_state("S-1", [one_game()])
    games, skips, _, _ = extract_series("S-1", [first, second])
    assert len(games) == 1 and skips == []


def test_player_without_champion_is_not_in_roster():
    g = one_game()
    g["teams"][0]["players"].append({"id": "P-SUB", "name": "Sub", "character": None})
    games, _, _, _ = extract_series("S-1", [fk.full_state("S-1", [g])])
    assert [e.player for e in games[0].rosters[A]] == ["P-ALPHA1", "P-ALPHA2", "P-ALPHA3", "P-ALPHA4", "P-ALPHA5"]


def test_null_drafter_or_draftable_skips_the_game():
    no_team = one_game("G-1", 1)
    no_team["draftActions"][3]["drafter"] = None
    no_champ = one_game("G-2", 2)
    no_champ["draftActions"][8]["draftable"] = None
    ok = one_game("G-3", 3)
    games, skips, _, _ = extract_series("S-1", [fk.full_state("S-1", [no_team, no_champ, ok])])
    assert [g.id for g in games] == ["G-3"]
    assert skips == [
        Skip("S-1", "G-1", "draft action missing a team or champion"),
        Skip("S-1", "G-2", "draft action missing a team or champion"),
    ]


# --- rolled-back games (issue 3) ---

def test_game_rolled_back_in_a_later_valid_session_is_dropped():
    first = fk.full_state("S-1", [one_game("G-1", 1), one_game("G-2", 2)])
    second = fk.full_state("S-1", [one_game("G-1", 1), one_game("G-2", 2, finished=False)])
    games, skips, _, _ = extract_series("S-1", [first, second])
    assert [g.id for g in games] == ["G-1"]
    assert skips == [Skip("S-1", "G-2", "rolled back in a later session")]


def test_game_absent_from_a_later_session_is_kept():
    first = fk.full_state("S-1", [one_game("G-1", 1), one_game("G-2", 2)])
    second = fk.full_state("S-1", [one_game("G-1", 1)])
    games, skips, _, _ = extract_series("S-1", [first, second])
    assert [g.id for g in games] == ["G-1", "G-2"]
    assert skips == []


def test_invalid_session_never_rolls_back():
    first = fk.full_state("S-1", [one_game("G-1", 1)])
    invalid = fk.full_state("S-1", [one_game("G-1", 1, finished=False)], valid=False)
    games, _, _, _ = extract_series("S-1", [first, invalid])
    assert [g.id for g in games] == ["G-1"]


def test_game_finished_again_after_a_rollback_is_kept():
    done = fk.full_state("S-1", [one_game("G-1", 1, winner=A)])
    rolled = fk.full_state("S-1", [one_game("G-1", 1, finished=False)])
    again = fk.full_state("S-1", [one_game("G-1", 1, winner=B)])
    games, skips, _, _ = extract_series("S-1", [done, rolled, again])
    assert [(g.id, g.winner) for g in games] == [("G-1", B)]
    assert skips == []


# --- one skip entry per game (issue 4) ---

def test_invalid_session_records_each_game_not_kept_elsewhere():
    invalid = fk.full_state("S-1", [one_game("G-1", 1), one_game("G-2", 2)], valid=False)
    valid = fk.full_state("S-1", [one_game("G-1", 1)])
    games, skips, _, _ = extract_series("S-1", [invalid, valid])
    assert [g.id for g in games] == ["G-1"]
    assert skips == [Skip("S-1", "G-2", "session invalid")]


def test_invalid_sessions_without_games_record_one_entry():
    empty1 = fk.full_state("S-1", [], valid=False)
    empty2 = fk.full_state("S-1", [], valid=False)
    _, skips, _, _ = extract_series("S-1", [empty1, empty2])
    assert skips == [Skip("S-1", None, "session invalid")]


def test_game_skipped_in_two_sessions_is_counted_once():
    s1 = fk.full_state("S-1", [one_game("G-1", 1, finished=False)])
    s2 = fk.full_state("S-1", [one_game("G-1", 1, finished=False)])
    bad = fk.full_state("S-1", [one_game("G-1", 1, finished=False)], valid=False)
    _, skips, _, _ = extract_series("S-1", [s1, bad, s2])
    assert skips == [Skip("S-1", "G-1", "game not finished")]


def test_a_valid_session_reason_wins_over_an_invalid_one():
    short = one_game("G-1", 1)
    short["draftActions"] = short["draftActions"][:19]
    valid = fk.full_state("S-1", [short])
    invalid = fk.full_state("S-1", [one_game("G-1", 1)], valid=False)
    _, skips, _, _ = extract_series("S-1", [valid, invalid])
    assert skips == [Skip("S-1", "G-1", "draft has 19 actions")]


def test_the_latest_valid_session_gives_the_reason():
    short = one_game("G-1", 1)
    short["draftActions"] = short["draftActions"][:19]
    s1 = fk.full_state("S-1", [one_game("G-1", 1, finished=False)])
    s2 = fk.full_state("S-1", [short])
    _, skips, _, _ = extract_series("S-1", [s1, s2])
    assert skips == [Skip("S-1", "G-1", "draft has 19 actions")]
