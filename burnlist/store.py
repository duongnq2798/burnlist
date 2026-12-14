"""Build the draft store: one JSON file in the git-ignored cache with every kept game's draft and rosters."""

import csv
import json
import sys
from dataclasses import asdict
from datetime import datetime, timezone
from pathlib import Path

from .extract import GameRecord, Skip, extract_series
from .feed import FeedUnreadable, read_feed
from .invariants import draft_order_deviations, fearless_violations, first_drafter, picks_match_rosters, slot_stability

STORE_VERSION = 1


class DataMissing(Exception):
    pass


def _series_rows(data_dir: Path) -> list[dict]:
    index = data_dir / "lol" / "series.csv"
    if not index.is_file():
        raise DataMissing(f"no LoL series index at {index} (lol/series.csv); set STL_DATA_DIR or pass --data")
    with open(index, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    return sorted(rows, key=lambda r: r["scheduled_start"])


def _game_json(g: GameRecord) -> dict:
    return {
        "id": g.id,
        "seriesId": g.series_id,
        "number": g.number,
        "patch": g.patch,
        "startedAt": g.started_at,
        "blue": g.blue,
        "red": g.red,
        "winner": g.winner,
        "firstDrafter": first_drafter(g),
        "draft": [{"type": a.type, "team": a.team, "champion": a.champion} for a in g.draft],
        "rosters": {t: [{"player": e.player, "champion": e.champion} for e in es] for t, es in g.rosters.items()},
    }


def _skip_json(s: Skip) -> dict:
    d = asdict(s)
    return {"seriesId": d["series_id"], "gameId": d["game_id"], "reason": d["reason"]}


def build_store(data_dir: Path, progress=None) -> dict:
    """Read lol/series.csv and every feed it lists; return the store dict (not written)."""
    rows = _series_rows(data_dir)
    games: list[GameRecord] = []
    skips: list[Skip] = []
    teams: dict[str, str] = {}
    players: dict[str, str] = {}
    series = []
    lines_skipped: dict[str, int] = {}
    read = 0
    for n, row in enumerate(rows, start=1):
        sid = row["series_id"]
        path = data_dir / row["file"]
        if not path.is_file():
            skips.append(Skip(sid, None, "feed file missing"))
            continue
        try:
            states, bad = read_feed(path)
        except FeedUnreadable:
            skips.append(Skip(sid, None, "feed unreadable"))
            continue
        read += 1
        if bad:
            lines_skipped[sid] = bad
        got, skipped, t, p = extract_series(sid, states)
        games += got
        skips += skipped
        teams.update(t)  # rows are in scheduled order, so later names win
        players.update(p)
        valid = [s for s in states if s.get("valid")]
        series.append({
            "id": sid,
            "event": row["event"],
            "stage": row["stage"],
            "scheduledStart": row["scheduled_start"],
            "format": (valid[-1] if valid else states[-1] if states else {}).get("format"),
            "linesSkipped": bad,
        })
        if progress and n % 50 == 0:
            progress(f"{n}/{len(rows)} series read")

    deviations = [{"gameId": g.id, "indices": d} for g in games if (d := draft_order_deviations(g))]
    return {
        "version": STORE_VERSION,
        "build": {
            "builtAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "dataDir": str(data_dir),
            "seriesRead": read,
            "gamesKept": len(games),
            # One entry per skipped game, at most once per (series, game); a feed with no games is one entry, game id null.
            "skipped": [_skip_json(s) for s in skips],
            "linesSkipped": lines_skipped,
            "draftOrderDeviations": deviations,
            "fearlessViolations": [
                {"seriesId": v["series_id"], "champion": v["champion"], "games": v["games"]}
                for v in fearless_violations(games)
            ],
            "picksMismatch": [g.id for g in games if not picks_match_rosters(g)],
            "slotStability": slot_stability(games),
            "redDraftedFirst": sum(1 for g in games if first_drafter(g) == g.red),
        },
        "teams": teams,
        "players": players,
        "series": series,
        "games": [_game_json(g) for g in games],
    }


def write_store(store: dict, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(store, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(path)


def summary(store: dict) -> str:
    b = store["build"]
    lines_skipped = b.get("linesSkipped", {})
    reasons: dict[str, int] = {}
    for s in b["skipped"]:
        reasons[s["reason"]] = reasons.get(s["reason"], 0) + 1
    lines = [
        f"series read: {b['seriesRead']}",
        f"games kept: {b['gamesKept']}",
        f"games skipped: {len(b['skipped'])}",
        *(f"  {k}: {v} {'game' if v == 1 else 'games'}" for k, v in sorted(reasons.items(), key=lambda kv: (-kv[1], kv[0]))),
        f"JSON lines skipped: {sum(lines_skipped.values())} in {len(lines_skipped)} series",
        f"draft-order deviations: {len(b['draftOrderDeviations'])} games",
        f"Fearless violations (champion picked twice in a series): {len(b['fearlessViolations'])}",
        f"games whose picks do not match rosters: {len(b['picksMismatch'])}",
        f"games where the red-side team drafted first: {b['redDraftedFirst']}",
        f"roster slot stability: {b['slotStability']}",
    ]
    return "\n".join(lines)


def run_build(data_dir: Path, out: Path) -> int:
    try:
        store = build_store(data_dir, progress=lambda m: print(m, file=sys.stderr))
    except DataMissing as e:
        print(f"build: {e}", file=sys.stderr)
        return 2
    write_store(store, out)
    print(summary(store))
    print(f"store written to {out} (git-ignored; never commit it)")
    return 0
