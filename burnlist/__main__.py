"""Command line: python -m burnlist {build,serve,check}."""

import argparse
import sys


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="burnlist", description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("check", help="fail if any data file is tracked by git")
    args = parser.parse_args(argv)

    if args.command == "check":
        from .check import main as check_main

        return check_main()
    return 2


if __name__ == "__main__":
    sys.exit(main())
