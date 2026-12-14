"""Fail if any GRID data, or anything built from it, is tracked by git.

The GRID data licence forbids redistribution, and a commit that is pushed redistributes.
Run `python -m burnlist check` before every commit.
"""

import subprocess
import sys

from .paths import repo_root

DATA_SUFFIXES = (".zst", ".jsonl", ".sqlite", ".parquet", ".duckdb")
DATA_NAMES = ("store.json",)
DATA_PREFIXES = (".cache/",)
DATA_FOLDER = "stl-hackathon-2026-grid-starter"


def forbidden(paths: list[str]) -> list[str]:
    """Return the paths that look like data or derived data, in their original order."""
    bad = []
    for path in paths:
        p = path.replace("\\", "/")
        name = p.rsplit("/", 1)[-1]
        if (
            p.lower().endswith(DATA_SUFFIXES)
            or name in DATA_NAMES
            or p.startswith(DATA_PREFIXES)
            or DATA_FOLDER in p
        ):
            bad.append(path)
    return bad


def main() -> int:
    result = subprocess.run(
        ["git", "ls-files", "--cached"],
        cwd=repo_root(),
        capture_output=True,
        text=True,
        check=True,
    )
    bad = forbidden([line for line in result.stdout.splitlines() if line])
    if bad:
        print("Data files are tracked by git. Remove them (and from history) before pushing:", file=sys.stderr)
        for path in bad:
            print(f"  {path}", file=sys.stderr)
        return 1
    print("check: no data files tracked")
    return 0
