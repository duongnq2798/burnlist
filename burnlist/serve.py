"""Local server: the built web app and the draft store, on 127.0.0.1 only."""

import json
import posixpath
import sys
import urllib.parse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

STORE_URL = "/data/store.json"
NO_STORE = {"error": "no store; run python -m burnlist build"}


class Handler(SimpleHTTPRequestHandler):
    store: Path

    def __init__(self, *args, store: Path, **kwargs):
        self.store = store
        super().__init__(*args, **kwargs)

    def log_message(self, format, *args):  # keep the console quiet
        pass

    def _send(self, status: int, body: bytes, ctype: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        clean = posixpath.normpath(path)
        if clean == STORE_URL:
            if self.store.is_file():
                self._send(200, self.store.read_bytes(), "application/json; charset=utf-8")
            else:
                self._send(404, json.dumps(NO_STORE).encode("utf-8"), "application/json; charset=utf-8")
            return
        root = Path(self.directory).resolve()
        target = (root / clean.lstrip("/")).resolve()
        if not target.is_relative_to(root):
            self._send(404, b"not found", "text/plain; charset=utf-8")
            return
        if clean != "/" and not target.is_file():
            # Single-page app: unknown paths get the app shell.
            index = root / "index.html"
            if index.is_file():
                self._send(200, index.read_bytes(), "text/html; charset=utf-8")
            else:
                self._send(404, b"not found", "text/plain; charset=utf-8")
            return
        self.path = clean
        super().do_GET()


def make_server(port: int, dist: Path, store: Path) -> ThreadingHTTPServer:
    handler = partial(Handler, directory=str(dist), store=store)
    return ThreadingHTTPServer(("127.0.0.1", port), handler)


def run_serve(port: int, dist: Path, store: Path) -> int:
    if not (dist / "index.html").is_file():
        print(f"serve: no built app at {dist}; run: cd web && npm install && npm run build", file=sys.stderr)
        return 2
    server = make_server(port, dist, store)
    if not store.is_file():
        print("serve: no store yet, so the app runs in manual mode (run python -m burnlist build for scouting)")
    print(f"Burnlist on http://127.0.0.1:{server.server_address[1]}  (Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0
