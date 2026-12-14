import csv
import json

from burnlist.__main__ import main
from burnlist.store import build_store, write_store
from tests import feedkit as fk

A, B, C = "T-ALPHA", "T-BRAVO", "T-CHARLIE"


def write_series_csv(data, rows):
    path = data / "lol" / "series.csv"
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["series_id", "event", "stage", "scheduled_start", "teams", "file"])
        w.writerows(rows)


def make_data(tmp_path):
    data = tmp_path / "data"
    g1 = fk.game("G-1", 1, A, B, A, fk.standard_draft(A, B, fk.CHAMPIONS[:20]))
    g2 = fk.game("G-2", 2, B, A, B, fk.standard_draft(B, A, fk.CHAMPIONS[20:40]))
    fk.write_feed(data / "lol" / "events_S-1_grid.jsonl.zst", [fk.session("S-1", [fk.full_state("S-1", [g1, g2])])])
    short = fk.game("G-3", 1, A, C, C, fk.standard_draft(A, C, fk.CHAMPIONS[:20]))
    short["draftActions"] = short["draftActions"][:19]
    fk.write_feed(data / "lol" / "events_S-2_grid.jsonl.zst",
                  [fk.session("S-2", [fk.full_state("S-2", [short], fmt="best-of-1")])], series_id="S-2")
    write_series_csv(data, [
        ["S-1", "Made-up League 2030", "Groups", "2030-01-01T10:00:00Z", "Alpha vs Bravo", "lol/events_S-1_grid.jsonl.zst"],
        ["S-2", "Made-up League 2030", "Groups", "2030-01-02T10:00:00Z", "Alpha vs Charlie", "lol/events_S-2_grid.jsonl.zst"],
        ["S-3", "Made-up League 2030", "Groups", "2030-01-03T10:00:00Z", "Bravo vs Charlie", "lol/events_S-3_grid.jsonl.zst"],
    ])
    return data


def test_build_store_end_to_end(tmp_path):
    store = build_store(make_data(tmp_path))

    assert store["version"] == 1
    b = store["build"]
    assert b["seriesRead"] == 2
    assert b["gamesKept"] == 2
    assert {(s["seriesId"], s["gameId"], s["reason"]) for s in b["skipped"]} == {
        ("S-2", "G-3", "draft has 19 actions"),
        ("S-3", None, "feed file missing"),
    }
    assert b["draftOrderDeviations"] == [] and b["fearlessViolations"] == [] and b["picksMismatch"] == []
    assert b["slotStability"] == 1.0
    assert b["redDraftedFirst"] == 0
    assert store["teams"][A] == "Team Alpha"
    assert store["series"][0] == {"id": "S-1", "event": "Made-up League 2030", "stage": "Groups",
                                  "scheduledStart": "2030-01-01T10:00:00Z", "format": "best-of-3",
                                  "linesSkipped": 0}
    g2 = store["games"][1]
    assert (g2["id"], g2["seriesId"], g2["number"], g2["blue"], g2["red"], g2["winner"], g2["patch"]) == (
        "G-2", "S-1", 2, B, A, B, "15.1")
    assert g2["draft"][0] == {"type": "ban", "team": B, "champion": fk.CHAMPIONS[20]}
    assert g2["firstDrafter"] == B
    assert g2["rosters"][A][0] == {"player": "P-ALPHA1", "champion": fk.CHAMPIONS[27]}


def test_write_store_round_trips(tmp_path):
    store = build_store(make_data(tmp_path))
    out = tmp_path / "cache" / "store.json"
    write_store(store, out)
    assert json.loads(out.read_text(encoding="utf-8"))["build"]["gamesKept"] == 2


def test_build_cli_missing_data_exits_2(tmp_path, capsys):
    assert main(["build", "--data", str(tmp_path / "nowhere")]) == 2
    assert "series.csv" in capsys.readouterr().err


def test_malformed_feeds_are_skipped_not_fatal(tmp_path, capsys):
    """A bad JSON line, a corrupt feed and a null draftable each skip what they break; the build still writes."""
    from compression import zstd

    data = make_data(tmp_path)
    lol = data / "lol"
    # S-1 gets one broken line between its envelopes.
    with zstd.open(lol / "events_S-1_grid.jsonl.zst", "rt", encoding="utf-8") as f:
        lines = f.read().splitlines()
    lines.insert(1, "{not json")
    with zstd.open(lol / "events_S-1_grid.jsonl.zst", "wt", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    # S-3 exists but its bytes are not a zstd frame.
    (lol / "events_S-3_grid.jsonl.zst").write_bytes(b"garbage, not zstd")
    # S-4 has a game whose draft action has no champion.
    g = fk.game("G-4", 1, B, C, B, fk.standard_draft(B, C, fk.CHAMPIONS[:20]))
    g["draftActions"][5]["draftable"] = None
    fk.write_feed(lol / "events_S-4_grid.jsonl.zst", [fk.session("S-4", [fk.full_state("S-4", [g])])], series_id="S-4")
    with open(lol / "series.csv", "a", newline="", encoding="utf-8") as f:
        csv.writer(f).writerow(["S-4", "Made-up League 2030", "Groups", "2030-01-04T10:00:00Z", "Bravo vs Charlie",
                                "lol/events_S-4_grid.jsonl.zst"])

    store = build_store(data)
    b = store["build"]
    assert b["gamesKept"] == 2
    assert {(s["seriesId"], s["gameId"], s["reason"]) for s in b["skipped"]} >= {
        ("S-3", None, "feed unreadable"),
        ("S-4", "G-4", "draft action missing a team or champion"),
    }
    s1 = next(s for s in store["series"] if s["id"] == "S-1")
    assert s1["linesSkipped"] == 1
    assert b["linesSkipped"] == {"S-1": 1}
    assert all(s["id"] != "S-3" for s in store["series"])

    from burnlist.store import summary
    text = summary(store)
    assert "feed unreadable" in text
    assert "draft action missing a team or champion" in text
    assert "JSON lines skipped: 1 in 1 series" in text


def test_summary_counts_games_skipped_by_reason(tmp_path):
    from burnlist.store import summary

    data = make_data(tmp_path)
    invalid = fk.full_state("S-5", [fk.game(f"G-5{i}", i, B, C, B, fk.standard_draft(B, C, fk.CHAMPIONS[:20]))
                                    for i in (1, 2)], valid=False)
    fk.write_feed(data / "lol" / "events_S-5_grid.jsonl.zst", [fk.session("S-5", [invalid]), fk.session("S-5", [invalid])],
                  series_id="S-5")
    with open(data / "lol" / "series.csv", "a", newline="", encoding="utf-8") as f:
        csv.writer(f).writerow(["S-5", "Made-up League 2030", "Groups", "2030-01-05T10:00:00Z", "Bravo vs Charlie",
                                "lol/events_S-5_grid.jsonl.zst"])
    store = build_store(data)
    pairs = [(s["seriesId"], s["gameId"]) for s in store["build"]["skipped"]]
    assert len(pairs) == len(set(pairs))  # each (series, game) at most once
    text = summary(store)
    assert "games skipped: 4" in text
    assert "  session invalid: 2 games" in text  # two sessions, the same two games
    assert "  draft has 19 actions: 1 game" in text
    assert "  feed file missing: 1 game" in text
