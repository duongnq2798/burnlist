"""Stream a GRID feed file and keep only what Burnlist needs: each feed session's final full state."""

import json
from pathlib import Path

from compression import zstd


def final_states(path: Path) -> list[dict]:
    """One seriesState per feed session: the last one sent with includesFullState true.

    A session starts at a `grid-started-feed` event. Sessions that never sent a full state are left out.
    The file is streamed line by line; envelopes are not kept.
    """
    states: list[dict | None] = []
    current: dict | None = None
    started = False
    with zstd.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            envelope = json.loads(line)
            for event in envelope.get("events", []):
                if event.get("type") == "grid-started-feed":
                    if started:
                        states.append(current)
                    started = True
                    current = None
                elif event.get("includesFullState") and event.get("seriesState"):
                    current = event["seriesState"]
    if started or current is not None:
        states.append(current)
    return [s for s in states if s is not None]
