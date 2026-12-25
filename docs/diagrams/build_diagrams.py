"""Draw every diagram in the README and docs: SVG here, PNG copies in png/.

    npm ci                                     # once, in this folder: the open fonts
    pip install fonttools brotli
    python docs/diagrams/build_diagrams.py     # writes the SVG files
    python docs/diagrams/build_diagrams.py --png                # also needs playwright with Chromium
    python docs/diagrams/build_diagrams.py --gallery <folder>   # 1500x1000 copies for an image gallery

The build stops when text leaves its box, when texts or boxes overlap, or when a connector crosses something it does
not belong to (kit.Canvas.lint). The shapes are written from the code they describe: when the code changes, change the
diagram here, not the exported file.
"""
from __future__ import annotations

import base64
import sys
from pathlib import Path

from kit import ASH, BG, BLUE, EMBER, INK, INK2, KIND, LINE, MUTED, RED, STRONG, SURFACE, SURFACE2, Canvas

HERE = Path(__file__).resolve().parent


def hero() -> Canvas:
    c = Canvas("hero", 1000, 320, "Burnlist",
               "Burnlist: plan the whole series, not just the next game. Under hard Fearless every game burns ten more "
               "champions: none are burned before game 1, forty before game 5.", header=False)
    c.mark(40, 40, 58)
    c.text(114, 90, "Burnlist", 64, "pro", INK)
    c.text(40, 150, "Plan the whole series,", 36, "pro", INK)
    c.text(40, 190, "not just the next game.", 36, "pro", INK)
    c.text(40, 232, "A Fearless Draft board for League of Legends", 16, "ui", INK2)
    c.text(40, 254, "coaching staff, with scouting counted from", 16, "ui", INK2)
    c.text(40, 276, "official GRID match data.", 16, "ui", INK2)
    # What hard Fearless does to a Bo5: five picks a side, so ten more champions gone after every game.
    x0, w, gap, base = 480, 84, 12, 238
    for g in range(5):
        x = x0 + g * (w + gap)
        c.raw(f'<rect x="{x}" y="44" width="{w}" height="{base - 32}" rx="6" fill="{SURFACE}" stroke="{LINE}"/>')
        for i in range(g * 10):
            cx, cy = x + 12 + (i % 5) * 15, base - 8 - (i // 5) * 19
            c.raw(f'<path d="M{cx - 5} {cy}h10" stroke="{EMBER}" stroke-width="7"/>')
        c.text(x + w / 2, 68, f"Game {g + 1}", 14, "ui6", INK, "middle")
        c.text(x + w / 2, 274, str(g * 10), 24, "pro", EMBER if g else MUTED, "middle")
    c.text(x0 + (5 * w + 4 * gap) / 2, 300, "champions burned before each game of a Bo5, hard Fearless", 13, "ui", MUTED, "middle")
    return c


def rules() -> Canvas:
    c = Canvas("fearless-rules", 1000, 566, "What a pick burns, under each rule",
               "Alpha picks Azir in game 1. Under hard Fearless neither team can pick Azir in game 2. Under soft Fearless "
               "only Alpha cannot. In a standard draft both still can. Bans never burn a champion.",
               "Example: Alpha picks Azir in game 1. Who can still pick Azir in game 2? Team names are made up.")
    w, g = 304, 20
    cards = [("Hard Fearless", 'fearless: "hard"', "A pick is gone for both teams.", False, False),
             ("Soft Fearless", 'fearless: "soft"', "A pick is gone for the team that picked it.", False, True),
             ("Standard draft", 'fearless: "off"', "Nothing carries over to the next game.", True, True)]
    for i, (t, code, body, a, b) in enumerate(cards):
        x = 24 + i * (w + g)
        r = c.box(t, x, 100, w, 242, "code", t, body, code)
        for j, (team, col, ok) in enumerate((("Alpha", BLUE, a), ("Bravo", RED, b))):
            y = 212 + j * 62
            c.raw(f'<rect x="{x + 14}" y="{y}" width="{w - 28}" height="50" rx="6" fill="{SURFACE2}" stroke="{LINE}"/>'
                  f'<path d="M{x + 14.5} {y + 6}v38" stroke="{col}" stroke-width="4"/>')
            c.text(x + 30, y + 31, team, 15, "ui6", col, owner=r)
            z = c.text(x + 104, y + 31, "Azir", 16, "ui6", INK if ok else ASH, owner=r)
            if not ok:
                c.raw(f'<path d="M{z.x - 4} {y + 25.5}H{z.x + z.w + 4}" stroke="{EMBER}" stroke-width="2.5"/>')
            c.text(x + w - 28, y + 31, "still free" if ok else "burned", 13.5, "ui6", MUTED if ok else EMBER, "end", owner=r)
    notes = [("Bans never burn", "Only picks burn a champion. A ban lasts for its own game."),
             ("A wasted ban is refused", "Banning a champion the opponent cannot pick anyway does nothing, so draft entry does not offer it."),
             ("Clear the last game", "An option: game 3 of a Bo3 or game 5 of a Bo5 starts with nothing burned.")]
    for i, (t, b) in enumerate(notes):
        x = 24 + i * (w + g)
        c.box(t, x, 364, w, 122, "coach", t, b)
    c.text(24, 520, "One function, unavailable() in web/src/rules/engine.ts, answers this question for the plan board, draft entry", 14, "ui", INK2)
    c.text(24, 541, "and the player pools, so they cannot disagree. A burned champion always comes with who picked it, and when.", 14, "ui", INK2)
    return c


def system() -> Canvas:
    c = Canvas("system-architecture", 1000, 748, "System architecture",
               "The GRID LoL feeds are read once by the build command into one local JSON store. A small local server gives "
               "the browser app and the store to the browser, where the rules engine and the scouting counts run. Plans "
               "stay in browser storage and can be exported as a file.",
               "Match files go in once. After that everything happens in one browser tab, on one computer.")
    c.band(24, 96, 952, 128, "FILES YOU SUPPLY", "Optional. Without them the board, the rules and draft entry still work.")
    c.box("index", 40, 132, 456, 78, "input", "Series list", "745 series, with event, stage and date", "lol/series.csv")
    c.box("feeds", 504, 132, 456, 78, "input", "GRID match feeds", "One compressed event stream per series", "lol/events_*_grid.jsonl.zst")
    c.band(24, 262, 952, 430, "ONE COMPUTER", "The match data stays here: no account, no upload. The app calls only its own local server.",
           dash=True, stroke=STRONG, ly=679)
    W, H = 262, 142
    c.box("build", 40, 286, W, H, "code", "Build", "Takes each session's final state, keeps games with a full draft, counts every skip.", "python -m burnlist build")
    c.box("store", 369, 286, W, H, "disk", "Draft store", "One JSON file: drafts, sides, winners, rosters. Git-ignored.", ".cache/store.json")
    c.box("serve", 698, 286, W, H, "code", "Local server", "Python's standard library, on 127.0.0.1 only. No API, two things to fetch.", "python -m burnlist serve")
    c.box("file", 40, 496, W, 128, "disk", "Plan file", "Your own plans and hand-entered games. Replayed games are left out.", "burnlist-us-vs-them.json")
    c.box("local", 369, 496, W, 128, "disk", "Browser storage", "The current plan, and the last one it replaced, so neither is lost.", "localStorage")
    c.box("app", 698, 496, W, 128, "coach", "Browser app", "Board, draft entry, scouting. Rules and counts run here.", "web (React, TypeScript)")
    c.link([(171, 224), (171, 286)], ("build",))
    c.label(185, 250, "read as a stream, once", "start")
    c.link([(302, 357), (369, 357)], ("build", "store"))
    c.label(335, 347, "writes")
    c.link([(631, 357), (698, 357)], ("store", "serve"))
    c.label(664, 347, "reads")
    c.link([(829, 428), (829, 496)], ("serve", "app"))
    c.label(817, 457, "the built app, and", "end")
    c.label(817, 475, "GET /data/store.json", "end", font="mono", size=12)
    c.link([(698, 560), (631, 560)], ("app", "local"), both=True)
    c.label(664, 550, "saves")
    c.link([(760, 624), (760, 640), (171, 640), (171, 624)], ("app", "file"), both=True)
    c.label(500, 657, "export and import")
    c.legend(724, ["input", "code", "disk", "coach"])
    return c


def _step(c: Canvas, n: str, title: str, body: str, x: float, y: float, w: float, h: float, kind: str) -> None:
    r = c.box(title, x, y, w, h, kind)
    tx = x + 14
    if n:
        c.text(tx, y + 30, n, 14, "mono6", MUTED, owner=r)
        tx += 16
    c.text(tx, y + 30, title, 16, "ui6", INK, owner=r)
    c.para(x + 14, y + 56, body, w - 28, 13.5, owner=r)


def user_flow() -> Canvas:
    c = Canvas("user-flow", 1000, 498, "User flow",
               "A coach sets up a series, scouts the opponent and plans every game. After each game they enter the draft, see "
               "what burned, fix the plan and go on to the next game. The plan can be exported. A real series can be "
               "replayed instead.",
               "Before the series, and in the few minutes between two games.")
    W, H, G = 214, 128, 32
    X = [24 + i * (W + G) for i in range(4)]
    y1, y2 = 100, 292
    _step(c, "1", "Set up the series", "Two teams, Bo1, Bo3 or Bo5, and the draft rule.", X[0], y1, W, H, "code")
    _step(c, "2", "Scout them", "Their bans, first picks and player pools, counted. Needs the GRID data.", X[1], y1, W, H, "coach")
    _step(c, "3", "Plan every game", "Bans, picks per role with backups, what we expect from them.", X[2], y1, W, H, "code")
    _step(c, "4", "Enter the draft", "After a game: 20 slots by keyboard. Type, Enter, next.", X[3], y1, W, H, "code")
    _step(c, "5", "See what burned", "The list grows, pools strike out, broken plans say why.", X[3], y2, W, H, "coach")
    _step(c, "6", "Fix the plan", "Swap in a backup while there is still time to think.", X[2], y2, W, H, "code")
    _step(c, "7", "Export the plan", "One file for the rest of the staff to import.", X[1], y2, W, H, "code")
    _step(c, "", "Replay a real series", "Pick one from the data; each real draft is one button.", X[0], y2, W, H, "coach")
    m, m2 = y1 + H / 2, y2 + H / 2
    names = ["Set up the series", "Scout them", "Plan every game", "Enter the draft"]
    for i in range(3):
        c.link([(X[i] + W, m), (X[i + 1], m)], (names[i], names[i + 1]))
    c.link([(X[3] + W / 2, y1 + H), (X[3] + W / 2, y2)], ("Enter the draft", "See what burned"))
    c.link([(X[3], m2), (X[2] + W, m2)], ("See what burned", "Fix the plan"))
    c.link([(X[2], m2), (X[1] + W, m2)], ("Fix the plan", "Export the plan"))
    c.link([(X[2] + W / 2, y2), (X[2] + W / 2, y1 + H)], ("Fix the plan", "Plan every game"), dash=True)
    c.label(X[2] + W / 2 + 12, 265, "next game", "start")
    c.link([(X[0] + W / 2, y1 + H), (X[0] + W / 2, y2)], ("Set up the series", "Replay a real series"), dash=True)
    c.label(X[0] + W / 2 + 12, 265, "or", "start")
    for x, col, s in ((24, STRONG, "The coach's input"), (182, BLUE, "What Burnlist shows")):
        c.raw(f'<rect x="{x}" y="457" width="16" height="11" rx="2.5" fill="{SURFACE}" stroke="{col}"/>')
        c.text(x + 24, 467, s, 12.5, "ui", MUTED)
    return c


def data_flow() -> Canvas:
    c = Canvas("data-flow", 1000, 820, "Data flow",
               "One GRID feed on its way to a scouting rate: the final state of each session, games with a full draft, who "
               "drafted first, the store, the check in the browser, the window of games, and a rate with its count.",
               "From a match feed to a rate a coach can check.")
    rows = [
        ("input", "A GRID feed", "One compressed file per series, one message per line.", "745 series read, 0 lines skipped", "Read as a stream with Python's standard library, no packages."),
        ("code", "Take the final state", "The last full state of each session in the feed.", "A later valid session wins", "A game that was rolled back in it is dropped."),
        ("code", "Keep games with a full draft", "20 actions, each with its team and champion.", "1,684 games kept, 57 skipped and counted", "44 in sessions GRID marks invalid, 8 with 19 actions, 5 with 18."),
        ("code", "Work out who drafted first", "The team that fits the standard order best.", "Red side drafted first in 238 games", "All in LCS and LEC 2026, so the side alone would be wrong."),
        ("disk", "Draft store", "Drafts, sides, winners and rosters in one JSON file.", "Written with its own report", "Draft order, champions picked twice, picks against rosters."),
        ("code", "Check it in the browser", "Every field the app reads, before anything is counted.", "All or nothing", "Half a store would give counts that look right and are not."),
        ("code", "Take the games in the window", "Events, dates and patches, set for each team.", "A replay stops the day before", "Unless you ask for every game, the replayed series is left out."),
        ("coach", "A rate with its count", "Bans, first picks and wins, out of those games.", "Count, total and 95% interval", "Under 10 games it is labelled a small sample."),
    ]
    y, h, g = 100, 66, 20
    for i, (k, t, b, s, n) in enumerate(rows):
        r = c.box(t, 24, y, 440, h, k)
        c.text(40, y + 28, t, 16, "ui6", INK, owner=r)
        c.text(40, y + 50, b, 13, "ui", INK2, owner=r)
        c.raw(f'<path d="M476 {y + h / 2}H508" stroke="{ASH}" stroke-width="1.6"/>')
        c.text(520, y + 28, s, 15, "ui6", INK2)
        c.text(520, y + 50, n, 13, "ui", MUTED)
        if i < len(rows) - 1:
            c.link([(244, y + h), (244, y + h + g)], (t, rows[i + 1][1]))
        y += h + g
    c.legend(796, ["input", "code", "disk", "coach"])
    return c


def components() -> Canvas:
    c = Canvas("component-architecture", 1000, 760, "Component architecture",
               "The React screens use four folders of pure TypeScript: rules, stats, plan and data. The data folder loads the "
               "store from the Python server. Python modules read the feeds and write the store.",
               "The modules in the repository. An arrow points from a part to the one it uses.")

    def row(y, items, x=40, w=920, gap=12, h=60):
        cw = (w - gap * (len(items) - 1)) / len(items)
        for i, (name, what, *kind) in enumerate(items):
            bx, bw = round(x + i * (cw + gap), 1), round(cw, 1)
            r = c.box(name, bx, y, bw, h, kind[0] if kind else "code", fill=SURFACE2)
            c.text(bx + 12, y + 25, name, 13.5, "mono6", INK, owner=r)
            c.text(bx + 12, y + 46, what, 12.5, "ui", INK2, owner=r)

    c.band(24, 96, 952, 186, "web/src/ui", "React screens. They only show what the folders below return.")
    row(134, [("SeriesSetup", "Teams, format, rule", "coach"), ("PlanBoard", "A column per game", "coach"), ("DraftEntry", "20 slots by keyboard", "coach")])
    row(206, [("BurnStrip", "The burned list", "coach"), ("ScoutingPanel", "Rates and player pools", "coach"), ("ReplayPicker", "Real series to replay", "coach")])
    c.band(24, 322, 952, 186, "Pure functions", "No React, no network except the one fetch in data/. Tested with Vitest.")
    row(360, [("rules/", "What is burned, problems in a draft, conflicts in a plan"), ("stats/", "Counts and Wilson intervals over a window of games")])
    row(432, [("plan/", "The plan, saving it, export and import checks"), ("data/", "Loads and checks the store, champion and team names")])
    c.link([(500, 282), (500, 322)])
    c.label(514, 306, "plain function calls", "start")
    c.band(24, 548, 952, 152, "burnlist (Python)", "Standard library only.")
    row(586, [("serve.py", "App and store"), ("store.py", "Builds the store"), ("feed.py", "Reads a feed"), ("extract.py", "Games, drafts"), ("invariants.py", "Order, Fearless")], gap=20)
    c.text(40, 674, "check.py stands apart: it fails if any data file is tracked by Git, and is run before every commit.", 13, "ui", INK2)
    c.link([(500, 508), (500, 548)])
    c.label(514, 532, "GET /data/store.json", "start", font="mono", size=12)
    c.legend(736, ["code", "coach"])
    return c


def sequence() -> Canvas:
    c = Canvas("sequence-diagram", 1000, 742, "Sequence: entering a draft between games",
               "The coach types a champion. Draft entry asks the rules engine what is burned and checks the draft after every "
               "slot. Enter saves the full draft to the plan, which is stored in the browser, and the rules engine then "
               "finds every later plan that is no longer possible.",
               "What happens from the first key to the warning on the next game's plan.")
    X = [96, 298, 500, 702, 904]
    names = [("Coach", "", "coach"), ("Draft entry", "ui/DraftEntry", "coach"), ("Rules engine", "rules/engine", "code"),
             ("Plan", "App, PlanBoard", "coach"), ("Browser storage", "plan/storage", "disk")]
    for x, (n, s, k) in zip(X, names):
        c.raw(f'<path d="M{x} 152V690" stroke="{ASH}" stroke-width="1.4"/>', "back")
        r = c.box(n, x - 72, 100, 144, 52, k)
        c.text(x, 123 if s else 131, n, 15, "ui6", INK, "middle", owner=r)
        if s:
            c.text(x, 142, s, 12, "mono", MUTED, "middle", owner=r)
    c.back.append(f'<rect x="24" y="170" width="560" height="232" rx="8" fill="none" stroke="{STRONG}" stroke-dasharray="6 5"/>')
    c.back.append(f'<path d="M584 186H708" stroke="{STRONG}" stroke-dasharray="6 5"/>')
    c.text(716, 190, "For each of the 20 slots", 13, "ui6", INK2)

    def msg(y, a, b, s, dash=False, font="ui"):
        x1, x2 = X[a], X[b]
        d = 5 if x2 > x1 else -5
        c.link([(x1 + d, y), (x2 - d, y)], dash=dash, color=MUTED if dash else INK2)
        c.label((x1 + x2) / 2 if abs(a - b) == 1 else (X[b] + X[b - 1]) / 2 if b > a else (X[a] + X[a - 1]) / 2, y - 9, s, font=font, size=12 if font == "mono" else 12.5)

    msg(206, 0, 1, "types “azi”")
    msg(244, 1, 2, "unavailable()", font="mono")
    msg(282, 2, 1, "burned, with reasons", True)
    msg(318, 0, 1, "Enter fills the slot")
    msg(350, 1, 2, "validateDraft()", font="mono")
    msg(386, 2, 1, "problems, or none", True)
    msg(440, 0, 1, "Enter saves")
    c.link([(X[1] + 5, 478), (X[3] - 5, 478)], color=INK2)
    c.label((X[1] + X[2]) / 2, 469, "the full draft")
    msg(516, 3, 4, "saved at once")
    msg(554, 3, 2, "planConflicts()", font="mono")
    msg(592, 2, 3, "conflicts, with reasons", True)
    c.link([(X[3] - 5, 640), (X[0] + 5, 640)], dash=True, color=MUTED)
    c.label((X[0] + X[1]) / 2, 631, "the new burned list,")
    c.label((X[0] + X[1]) / 2, 659, "warnings and pools")
    c.para(716, 212, "Burned champions are not offered. Save stays off until all ten picks are in and no problem is left.", 176, 13, fill=MUTED)
    c.raw(f'<path d="M24 718h26" stroke="{INK2}" stroke-width="1.6"/><path d="M124 718h26" stroke="{MUTED}" stroke-width="1.6" stroke-dasharray="5 4"/>')
    c.text(58, 722, "Call", 12.5, "ui", MUTED)
    c.text(158, 722, "Answer", 12.5, "ui", MUTED)
    return c


ALL = [hero, rules, user_flow, system, data_flow, components, sequence]


def main() -> None:
    problems = []
    for fn in ALL:
        c = fn()
        problems += [f"{c.slug}: {p}" for p in c.lint()]
        out = HERE / f"{c.slug}.svg"
        out.write_text(c.svg(), encoding="utf-8", newline="\n")
        print(f"{out.name}  {c.w}x{c.h}  {out.stat().st_size // 1024} KB")
    if problems:
        print("\n".join(problems))
        raise SystemExit(f"{len(problems)} layout problems")
    if "--png" in sys.argv:
        (HERE / "png").mkdir(exist_ok=True)
        _shoot(lambda c: (c.w, c.h, 1, HERE / "png" / f"{c.slug}.png"))
    if "--gallery" in sys.argv:
        folder = Path(sys.argv[sys.argv.index("--gallery") + 1])
        folder.mkdir(parents=True, exist_ok=True)
        # 3:2, each diagram centred on the background.
        _shoot(lambda c: (1500, 1000, min(1420 / c.w, 940 / c.h), folder / f"{c.slug}.png"))


def _shoot(plan) -> None:
    """PNG copies at twice the size; Devpost takes no SVG. ``plan`` gives width, height, zoom and file for a canvas."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        for fn in ALL:
            c = fn()
            w, h, k, out = plan(c)
            page = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2)
            src = base64.b64encode(c.svg().encode()).decode()
            page.set_content(f'<body style="margin:0;height:100vh;display:grid;place-items:center;background:{BG}">'
                             f'<img width="{c.w * k:.0f}" src="data:image/svg+xml;base64,{src}">')
            page.wait_for_function("document.images[0].complete")
            page.screenshot(path=out)
            page.close()
        b.close()


if __name__ == "__main__":
    main()
