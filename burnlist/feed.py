"""Stream a GRID feed file and keep only what Burnlist needs: each feed session's final full state."""

import json
from pathlib import Path

from compression import zstd


class FeedUnreadable(Exception):
    """The feed's bytes cannot be decompressed or decoded (a corrupt or truncated zstd frame, not UTF-8)."""


def read_feed(path: Path) -> tuple[list[dict], int]:
    """One seriesState per feed session (the last one sent with includesFullState true), and the number of lines
    skipped because they were not a JSON envelope.

    A session starts at a `grid-started-feed` event. Sessions that never sent a full state are left out.
    The file is streamed line by line; envelopes are not kept. A line that is not valid JSON, or is JSON but not
    an object, is skipped and counted. Bytes that cannot be decompressed or decoded anywhere in the file raise
    FeedUnreadable: what was read before them is not trusted either.
    """
    states: list[dict | None] = []
    current: dict | None = None
    started = False
    bad = 0
    try:
        with zstd.open(path, "rt", encoding="utf-8") as f:
            for line in f:
                if not line.strip():
                    continue
                try:
                    envelope = json.loads(line)
                except json.JSONDecodeError:
                    bad += 1
                    continue
                if not isinstance(envelope, dict):
                    bad += 1
                    continue
                for event in envelope.get("events") or []:
                    if not isinstance(event, dict):
                        continue
                    if event.get("type") == "grid-started-feed":
                        if started:
                            states.append(current)
                        started = True
                        current = None
                    elif event.get("includesFullState") and isinstance(event.get("seriesState"), dict):
                        current = event["seriesState"]
    except (zstd.ZstdError, EOFError, UnicodeDecodeError) as e:
        raise FeedUnreadable(f"{path.name}: {type(e).__name__}: {e}") from e
    if started or current is not None:
        states.append(current)
    return [s for s in states if s is not None], bad


def final_states(path: Path) -> list[dict]:
    """The sessions' final states only (see read_feed)."""
    return read_feed(path)[0]
