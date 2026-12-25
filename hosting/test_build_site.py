"""Tests for the hosted build, with a made-up app and store: .venv\\Scripts\\python -m pytest hosting"""

import re

import pytest

import build_site

STORE = {
    "teams": {"T-ALPHA": "Alpha Esports"},
    "players": {f"P-A{i}": f"Nick{i}" for i in range(9)},
    "series": [{"id": "S-1", "event": "Made Up Cup", "scheduledStart": "2030-01-01T09:00:00Z"}],
    "games": [{"id": "G-1", "startedAt": None}],
}


@pytest.fixture
def folders(tmp_path):
    dist, site = tmp_path / "dist", tmp_path / "site"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text(
        '<head><script type="module" src="/assets/index-a1.js"></script></head><body><div id="root"></div></body>')
    (dist / "assets" / "index-a1.js").write_text("app()")
    build_site.build(dist, site)
    return dist, site


def write_asset(folders, text):
    """Change the app itself, so the site's copy still matches it."""
    for folder in folders:
        (folder / "assets" / "index-a1.js").write_text(text)


def test_the_bar_is_above_the_app_and_the_store_answer_runs_before_it(folders):
    dist, site = folders
    page = (site / "index.html").read_text(encoding="utf-8")
    assert page.index("no-store.js") < page.index('type="module"')
    assert page.index('href="/example/"') < page.index('<div id="root">')
    assert build_site.problems(site, dist, STORE) == []


def test_an_extra_file_is_refused(folders):
    dist, site = folders
    (site / "data").mkdir()
    (site / "data" / "store.json").write_text("{}")
    assert build_site.problems(site, dist) == ["data/store.json: not a file of the hosted version"]


def test_a_changed_app_file_is_refused(folders):
    dist, site = folders
    (site / "assets" / "index-a1.js").write_text("other()")
    assert build_site.problems(site, dist) == ["assets/index-a1.js: not the same as the file it was copied from"]


@pytest.mark.parametrize("value", ["G-1", "S-1", "P-A3", "Alpha Esports", "Made Up Cup", "2030-01-01T09:00:00Z"])
def test_one_value_from_the_store_is_refused(folders, value):
    dist, site = folders
    write_asset(folders, f'x=["{value}"]')
    assert [p for p in build_site.problems(site, dist, STORE) if "GRID store" in p]


@pytest.mark.parametrize(("count", "refused"), [(5, False), (6, True)])
def test_a_few_nicknames_are_chance_and_more_are_a_leak(folders, count, refused):
    dist, site = folders
    write_asset(folders, " ".join(f"Nick{i}" for i in range(count)))
    assert bool(build_site.problems(site, dist, STORE)) is refused


def test_the_example_page_uses_the_storage_keys_of_the_app():
    keys = r'"(burnlist\.series\.[\w.]+)"'
    app = (build_site.ROOT / "web/src/plan/storage.ts").read_text(encoding="utf-8")
    page = (build_site.HERE / "load-example.js").read_text(encoding="utf-8")
    assert sorted(re.findall(keys, page)) == sorted(re.findall(keys, app)) != []
