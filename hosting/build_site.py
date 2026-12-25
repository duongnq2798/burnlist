"""Build the hosted version of Burnlist in hosting/site: the built app, unchanged, plus a bar that explains it.

    cd web; npm run build; cd ..
    .venv\\Scripts\\python hosting/build_site.py
    npx wrangler dev -c hosting/wrangler.jsonc        # look at it locally

The site holds no GRID data. This script stops if a file is there that should not be, if an app file differs from
web/dist, or if anything from the local store (.cache/store.json, when there is one) appears in a file.
"""

import json
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DIST = ROOT / "web" / "dist"
SITE = HERE / "site"
STORE = ROOT / ".cache" / "store.json"

COPIES = {
    "hosted.css": HERE / "hosted.css",
    "icon.svg": HERE / "icon.svg",
    "no-store.js": HERE / "no-store.js",
    "load-example.js": HERE / "load-example.js",
    "example/index.html": HERE / "example.html",
    "example/plan.json": ROOT / "docs" / "examples" / "example-plan.json",
}
APP_ASSET = re.compile(r"assets/index-[\w-]+\.(js|css)")
# Team ids are short numbers and some nicknames are ordinary words, so a few of each turn up in any program by
# chance. More than this is a leak. For everything else in the store, one is.
BY_CHANCE = 5


def insert_before(text: str, marker: str, addition: str) -> str:
    if text.count(marker) != 1:
        raise SystemExit(f"build_site: expected {marker} once in web/dist/index.html")
    return text.replace(marker, addition.strip() + "\n    " + marker)


def build(dist: Path = DIST, site: Path = SITE) -> None:
    if not (dist / "index.html").is_file():
        raise SystemExit(f"build_site: no built app at {dist}; run: cd web && npm ci && npm run build")
    if site.exists():
        shutil.rmtree(site)
    shutil.copytree(dist, site)
    page = (dist / "index.html").read_text(encoding="utf-8")
    page = insert_before(page, '<script type="module"', (HERE / "head.html").read_text(encoding="utf-8"))
    page = insert_before(page, '<div id="root">', (HERE / "bar.html").read_text(encoding="utf-8"))
    (site / "index.html").write_text(page, encoding="utf-8", newline="\n")
    for name, source in COPIES.items():
        (site / name).parent.mkdir(exist_ok=True)
        shutil.copyfile(source, site / name)


def words(text: str) -> str:
    """The text as single-spaced words, so a name is found whatever punctuation is around it."""
    return " " + " ".join(re.findall(r"\w+", text)) + " "


def store_terms(store: dict) -> dict[str, tuple[set[str], int]]:
    """What to look for: each kind of value in the store, and how many different ones may appear in a file."""
    series, games = store["series"], store["games"]
    return {
        "game id": ({g["id"] for g in games}, 0),
        "series id": ({s["id"] for s in series}, 0),
        "player id": (set(store["players"]), 0),
        "team name": (set(store["teams"].values()), 0),
        "event": ({s["event"] for s in series}, 0),
        "start time": ({g["startedAt"] for g in games} | {s["scheduledStart"] for s in series}, 0),
        "team id": (set(store["teams"]), BY_CHANCE),
        "player name": (set(store["players"].values()), BY_CHANCE),
    }


def problems(site: Path = SITE, dist: Path = DIST, store: dict | None = None) -> list[str]:
    found = []
    files = {p.relative_to(site).as_posix(): p for p in site.rglob("*") if p.is_file()}
    assets = {name: dist / name for name in files if APP_ASSET.fullmatch(name)}
    copies = {**COPIES, **assets}
    for name in files:
        if name != "index.html" and name not in copies:
            found.append(f"{name}: not a file of the hosted version")
    for name, source in copies.items():
        if name not in files or not source.is_file() or files[name].read_bytes() != source.read_bytes():
            found.append(f"{name}: not the same as the file it was copied from")
    if store is None:
        return found
    texts = {name: words(p.read_text(encoding="utf-8", errors="replace")) for name, p in files.items()}
    for kind, (terms, allowed) in store_terms(store).items():
        needles = [words(t) for t in terms if t and t.strip()]
        for name, text in texts.items():
            hits = sum(n in text for n in needles)
            if hits > allowed:
                found.append(f"{name}: holds {hits} {kind} value(s) from the GRID store")
    return found


def main() -> int:
    store = json.loads(STORE.read_text(encoding="utf-8")) if STORE.is_file() else None
    build()
    bad = problems(store=store)
    for p in sorted(SITE.rglob("*")):
        if p.is_file():
            print(f"  {p.relative_to(SITE).as_posix():32} {p.stat().st_size:>8,} bytes")
    if bad:
        shutil.rmtree(SITE)  # nothing is left behind that could be published
        print("build_site: stopped, and hosting/site was removed:", *bad, sep="\n  ", file=sys.stderr)
        return 1
    searched = "searched for the values in the local store" if store else "no local store here to search for"
    print(f"build_site: ok. Only the expected files, app files unchanged, {searched}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
