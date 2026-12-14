from burnlist.check import forbidden


def test_forbidden_flags_data_and_cache():
    tracked = [
        "burnlist/check.py",
        "x/events_1_grid.jsonl.zst",
        "a.jsonl",
        ".cache/store.json",
        "db.sqlite",
        "t.parquet",
        "t.duckdb",
        "stl-hackathon-2026-grid-starter/meta/teams.csv",
        "store.json",
    ]
    assert forbidden(tracked) == tracked[1:]


def test_forbidden_passes_code():
    assert forbidden(["web/src/rules/engine.ts", "README.md"]) == []
