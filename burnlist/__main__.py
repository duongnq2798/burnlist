"""Command line: python -m burnlist {build,serve,check}."""

import argparse
import sys


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="burnlist", description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("check", help="fail if any data file is tracked by git")
    build = sub.add_parser("build", help="read the GRID LoL feeds and write the draft store to .cache/")
    build.add_argument("--data", help="GRID starter folder (default: $STL_DATA_DIR or ../stl-hackathon-2026-grid-starter)")
    serve = sub.add_parser("serve", help="serve the built app and the store on 127.0.0.1")
    serve.add_argument("--port", type=int, default=8770)
    args = parser.parse_args(argv)

    if args.command == "serve":
        from .paths import dist_dir, store_path
        from .serve import run_serve

        return run_serve(args.port, dist_dir(), store_path())

    if args.command == "build":
        from pathlib import Path

        from .paths import data_dir, store_path
        from .store import run_build

        return run_build(Path(args.data).resolve() if args.data else data_dir(), store_path())

    if args.command == "check":
        from .check import main as check_main

        return check_main()
    return 2


if __name__ == "__main__":
    sys.exit(main())
