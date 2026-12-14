import json
import threading
import urllib.error
import urllib.request

import pytest

from burnlist.serve import make_server


@pytest.fixture
def site(tmp_path):
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<html>burnlist app</html>", encoding="utf-8")
    (dist / "assets" / "app.js").write_text("console.log(1)", encoding="utf-8")
    (tmp_path / "secret.txt").write_text("top secret", encoding="utf-8")
    store = tmp_path / "cache" / "store.json"
    server = make_server(0, dist, store)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{server.server_address[1]}", store
    server.shutdown()
    server.server_close()


def get(url):
    try:
        with urllib.request.urlopen(url) as r:
            return r.status, r.headers.get("Content-Type", ""), r.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type", ""), e.read().decode("utf-8")


def test_serves_store(site):
    base, store = site
    store.parent.mkdir(parents=True)
    store.write_text('{"version": 1}', encoding="utf-8")
    status, ctype, body = get(base + "/data/store.json")
    assert status == 200 and "application/json" in ctype and json.loads(body) == {"version": 1}


def test_store_missing_is_404_json(site):
    base, _ = site
    status, ctype, body = get(base + "/data/store.json")
    assert status == 404 and "application/json" in ctype
    assert "burnlist build" in json.loads(body)["error"]


def test_serves_assets_and_spa_fallback(site):
    base, _ = site
    assert get(base + "/assets/app.js")[2] == "console.log(1)"
    status, _, body = get(base + "/series/plan")
    assert status == 200 and "burnlist app" in body


def test_no_path_traversal(site):
    base, _ = site
    for path in ("/../secret.txt", "/%2e%2e/secret.txt", "/assets/..%2f..%2fsecret.txt"):
        assert "top secret" not in get(base + path)[2]


def test_binds_loopback_only(tmp_path):
    server = make_server(0, tmp_path, tmp_path / "store.json")
    try:
        assert server.server_address[0] == "127.0.0.1"
    finally:
        server.server_close()


def head(url):
    req = urllib.request.Request(url, method="HEAD")
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def same_as_get(base, path):
    """HEAD answers with GET's status and headers (Date aside) and no body."""
    h_status, h_headers, h_body = head(base + path)
    try:
        with urllib.request.urlopen(base + path) as r:
            g_status, g_headers = r.status, dict(r.headers)
    except urllib.error.HTTPError as e:
        g_status, g_headers = e.code, dict(e.headers)
    h_headers.pop("Date", None)
    g_headers.pop("Date", None)
    assert h_body == b""
    assert (h_status, h_headers) == (g_status, g_headers)
    return h_status, h_headers


def test_head_store_present(site):
    base, store = site
    store.parent.mkdir(parents=True)
    store.write_text('{"version": 1}', encoding="utf-8")
    status, headers = same_as_get(base, "/data/store.json")
    assert status == 200 and "application/json" in headers["Content-Type"]
    assert headers["Content-Length"] == str(len('{"version": 1}'))


def test_head_store_missing(site):
    base, _ = site
    status, headers = same_as_get(base, "/data/store.json")
    assert status == 404 and "application/json" in headers["Content-Type"]


def test_head_app_path_gets_the_shell(site):
    base, _ = site
    status, headers = same_as_get(base, "/series/plan")
    assert status == 200 and "text/html" in headers["Content-Type"]


def test_head_static_file(site):
    base, _ = site
    status, headers = same_as_get(base, "/assets/app.js")
    assert status == 200 and headers["Content-Length"] == str(len("console.log(1)"))


def test_head_no_path_traversal(site):
    base, _ = site
    for path in ("/../secret.txt", "/%2e%2e/secret.txt", "/assets/..%2f..%2fsecret.txt"):
        # normpath folds these into the dist root, so GET answers with the app shell; HEAD must answer the same.
        status, headers = same_as_get(base, path)
        assert status in (200, 404) and headers.get("Content-Length") != str(len("top secret"))
