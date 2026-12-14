"""Where things live: the repo, the GRID data folder (never inside the repo) and the git-ignored cache."""

import os
from pathlib import Path


def repo_root() -> Path:
    return Path(__file__).resolve().parent.parent


def data_dir() -> Path:
    env = os.environ.get("STL_DATA_DIR")
    if env:
        return Path(env).resolve()
    return (repo_root().parent / "stl-hackathon-2026-grid-starter").resolve()


def cache_dir() -> Path:
    return repo_root() / ".cache"


def store_path() -> Path:
    return cache_dir() / "store.json"


def dist_dir() -> Path:
    return repo_root() / "web" / "dist"
