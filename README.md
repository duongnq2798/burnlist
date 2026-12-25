<p align="center">
  <img src="docs/diagrams/hero.svg" width="100%" alt="Burnlist: plan the whole series, not just the next game. Under hard Fearless ten more champions are burned after every game: none before game 1, forty before game 5.">
</p>

<p align="center">
  <a href="https://burnlist.maatonbase.workers.dev/example/"><b>Try the board online</b></a> ·
  <a href="https://youtu.be/Fcey_B5Mzmw"><b>Watch the demo (2:33)</b></a> ·
  <a href="#run-it"><b>Run it</b></a> ·
  <a href="docs/USER_GUIDE.md">User guide</a> ·
  <a href="docs/ARCHITECTURE.md">Architecture</a> ·
  <a href="docs/METHOD.md">Method and limits</a> ·
  <a href="AI_SHOWCASE.md">How AI was used</a> ·
  <a href="docs/JETBRAINS.md">JetBrains log</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-e2701b?labelColor=18202b" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/python-3.14%2B%2C%20no%20packages-2f5fd0?labelColor=18202b" alt="Python 3.14 or newer, no packages needed to run">
  <img src="https://img.shields.io/badge/react-18-2f5fd0?labelColor=18202b" alt="React 18">
  <img src="https://img.shields.io/badge/runs-on%20your%20machine-4c5868?labelColor=18202b" alt="Runs on your machine">
</p>

**Burnlist is a Fearless Draft board for League of Legends coaching staff.** Plan every game of a series on one screen, enter each draft by keyboard between games, and see at once which champions are gone and which of your later plans no longer work. With the official GRID match data it also counts what the opponent bans, first-picks and plays.

Built for the Cloud9 × JetBrains *Sky's The Limit* Hackathon 2026, Category 2 (League of Legends), on the "Modular Draft Organizer supporting Fearless Draft rules" blueprint.

<img src="docs/screenshots/plan-board.png" width="100%" alt="The plan board of a Bo5 between two made-up teams. Games 1 and 2 are entered, their twenty picks are struck through at the top, and games 3 and 4 show three warnings about picks that no longer work.">

<sub>The real app, running without the GRID data. The teams are made up and the drafts were typed by hand; <a href="https://burnlist.maatonbase.workers.dev/example/">open this series in your browser</a>, or load it from <a href="docs/examples/example-plan.json">example-plan.json</a>.</sub>

## The problem

Under Fearless Draft, a champion picked in one game of a series cannot be picked again in that series. With the hard version of the rule, a Bo5 that goes the distance has 40 champions gone before the last game. So a Bo5 is one plan, not five drafts: which comfort picks to spend early, which to save, and what the opponent will still have in game 4. There are only a few minutes between games to work that out again.

## What Burnlist does about it

| | What you get | Why it helps |
|---|---|---|
| **Plan board** | A column per game: our bans, our pick for each role with backups, the picks we expect from them, notes | The whole series on one screen |
| **Warnings in place** | "Sejuani was picked by Team Alpha in game 1", "you planned Ashe in games 3 and 4", "if they pick Aurora in game 3, it is gone for game 4" | A broken plan is found now, not in champion select |
| **Draft entry** | Twenty slots in draft order: type, Enter, next slot. Burned champions are not offered, and the list says who picked each one | Fast enough for the break between games |
| **Modular rules** | Hard Fearless, soft Fearless, standard draft, and an option that clears the list for the last possible game | One board for every league's format |
| **Scouting** (GRID data) | Their bans when drafting first and second, their first picks, and each player's champions with what is still free | Counts with 95% intervals, never a prediction |
| **Replay** (GRID data) | Step through a real series game by game and watch the burned list grow | Learn from a series, or try the tool in a minute |
| **Plan files** | Export and import a plan as one file | Share it with the staff without a spreadsheet |

<img src="docs/diagrams/fearless-rules.svg" width="100%" alt="What a pick burns under each rule. Alpha picks Azir in game 1. Hard Fearless: neither team can pick Azir in game 2. Soft Fearless: only Alpha cannot. Standard draft: both still can. Bans never burn a champion.">

### How a coach uses it

<img src="docs/diagrams/user-flow.svg" width="100%" alt="User flow: set up the series, scout them, plan every game, enter the draft after a game, see what burned, fix the plan, go on to the next game, export the plan. Or replay a real series.">

The [user guide](docs/USER_GUIDE.md) walks through each step, with every key.

<a id="install-and-run"></a>

## Run it

**Nothing to install:** the [hosted board](https://burnlist.maatonbase.workers.dev/example/) opens the example series in your browser. The rules, draft entry, the warnings and plan files all work there, and your plans stay in your browser. It has no GRID data, so scouting and replay are only in the [video](https://youtu.be/Fcey_B5Mzmw?t=28) and in your own install.

To install it, you need **Python 3.14 or newer**, **Node.js 20 or newer** and **Git**. There are no accounts and no API keys. Burnlist was developed and tested on Windows; the macOS and Linux commands are the same steps, not yet tried there.

### 1. Install and start: the board, without any data

Windows (PowerShell):

```powershell
git clone https://github.com/duongnq2798/burnlist.git
cd burnlist
py -3.14 -m venv .venv
.venv\Scripts\python -m pip install -e ".[dev]"
cd web
npm ci
npm run build
cd ..
.venv\Scripts\python -m burnlist serve
```

macOS or Linux:

```bash
git clone https://github.com/duongnq2798/burnlist.git
cd burnlist
python3.14 -m venv .venv
.venv/bin/python -m pip install -e ".[dev]"
(cd web && npm ci && npm run build)
.venv/bin/python -m burnlist serve
```

The install takes a few minutes, most of it downloads.

Open <http://127.0.0.1:8770>. To see a series in progress at once, press **Import plan** and choose `docs/examples/example-plan.json`.

### 2. Add the GRID data: scouting and replay

The data licence does not allow publishing the data or anything built from it, so it is not in this repository and not in the hosted board. Put the official repository **next to** the `burnlist` folder; its `lol` folder is about 360 MB. Stop the server (Ctrl+C), then, from the `burnlist` folder:

```bash
cd ..
git clone --filter=blob:none --sparse https://github.com/cloud9esports/stl-hackathon-2026-grid-starter.git
cd stl-hackathon-2026-grid-starter
git sparse-checkout set lol
cd ../burnlist
```

Then build the store once, start the server and reload the page (on macOS or Linux, use `.venv/bin/python`):

```powershell
.venv\Scripts\python -m burnlist build     # about 3–4 minutes: reads all 745 LoL series
.venv\Scripts\python -m burnlist serve
```

### A 60-second tour with the data

1. Press **Replay a real series**. The filter already reads "Cloud9"; choose the LCS series of 2026-10-03, as Cloud9 Kia: the one in the video. Any Bo5 works; steps 4 and 5 need games that are not played yet.
2. The scouting panel shows the opponent's bans, first picks and player pools, counted only from the games before that series.
3. Press **Show the real game 1**, then 2 and 3. The burned list grows and the pools strike out what is gone.
4. In the plans for games 4 and 5, choose the same champion as the main pick: the warning appears at once.
5. Press **Enter game 5 draft** and type a champion that was already picked: it is not offered, and the board says why.
6. **Export plan** writes your own plans and hand-entered games to a file. Games replayed from GRID data are left out.

If something does not work, see [the fixes](docs/USER_GUIDE.md#if-something-goes-wrong).

### Settings

| Setting | Default | Purpose |
|---|---|---|
| `STL_DATA_DIR` (environment variable), or `build --data <folder>` | `../stl-hackathon-2026-grid-starter` | Where the GRID data is |
| `serve --port <number>` | `8770` | The port, always on 127.0.0.1 |

## How it works

`build` reads the match files once into one local file. `serve` hands that file and the app to the browser. The rules, the warnings and every count run in the browser, as small functions that are tested without it.

<img src="docs/diagrams/system-architecture.svg" width="100%" alt="System architecture: GRID feeds are read once by the build command into a local JSON store; a local server gives the app and the store to the browser; plans stay in browser storage and can be exported as a file.">

**From a match feed to a rate**

<img src="docs/diagrams/data-flow.svg" width="100%" alt="Data flow: a GRID feed, its final state, games with a full draft, who drafted first, the draft store, a check in the browser, the games in the window, and a rate with its count.">

**What happens when a coach enters a draft**

<img src="docs/diagrams/sequence-diagram.svg" width="100%" alt="Sequence: for each slot, draft entry asks the rules engine what is burned and checks the draft. Enter saves it to the plan, which is stored in the browser, and the rules engine finds every later plan that no longer works.">

**The modules**

<img src="docs/diagrams/component-architecture.svg" width="100%" alt="Component architecture: React screens call four folders of pure functions, rules, stats, plan and data; the data folder loads the store from the Python server, whose modules read the feeds and build the store.">

The reasons behind each choice are in [ARCHITECTURE](docs/ARCHITECTURE.md).

## What the data build found

`python -m burnlist build` on the GRID LoL data (745 series) printed:

- 1684 games kept, 57 games skipped: 44 in sessions GRID marked invalid and not kept from another session, 8 whose draft has 19 actions, 5 with 18. Each skipped game is counted once.
- No champion was picked twice in a series in the kept games, which is consistent with hard Fearless throughout.
- In 238 games, all in LCS and LEC 2026, the team on red side made the first ban and pick. Burnlist therefore tracks who drafts first separately from the side, and its rules and scouting follow the drafting order.
- 2 games differ from the standard draft order in one pair of actions; they are kept and listed in the store's build report.
- A player sits in the same roster slot in 72.39% of player-games, so roster order is not a reliable role; the app shows pools per player, without roles.

## Why you can trust a number

- **It is a count.** Every rate shows its count, its total and a Wilson 95% interval. Under 10 games it is marked "small sample", and with none it says "no games".
- **It is not a prediction.** A pool is what a player has played in the data, never what they will pick.
- **It cannot see the future.** Scouting a replayed series counts only games before that series, until you ask for all of them.
- **No language model is in the product.** Every sentence with a number is a template filled with counts.
- **Wrong data is refused.** A damaged store or plan file is rejected with the reason, because half of one would give counts that look right and are not.

How each number is counted, and what it cannot tell you: [METHOD](docs/METHOD.md).

## Limits

- One coach, one browser. Staff share a plan as a file; there is no live shared board.
- The GRID release covers LCK and LTA 2025, LEC 2025 and 2026, and LCS 2026. Scrims, solo queue and other leagues are not in it.
- Pools are per player, without roles, because the data does not say the role reliably.
- Burnlist does not recommend picks or give a draft a score.

## Built with

| | Used for | Why this one |
|---|---|---|
| Python 3.14, standard library only | Reading the feeds, building the store, the local server, the data check | It reads Zstandard, the feeds' compression, without a package |
| TypeScript (strict), React 18 | The app | The rules and counts are pure functions, so the screen and the tests use the same code |
| Vite | Building the app | One command, and a small result: 67 kB of JavaScript, gzipped |
| pytest, Vitest | Tests | Fast, and need no GRID data |

**JetBrains tools.** The Claude Agent in JetBrains Air, inside PyCharm, made every change to the app after v1: 18 sessions and 42 commits. PyCharm holds the interpreter and four shared run configurations. The hosted board uses that app unchanged; the bar above it and its build (`hosting/`) were made with Claude Code. What was done where, with screenshots and reviews: [JETBRAINS](docs/JETBRAINS.md). Every prompt, word for word: [PROMPTS](docs/air/PROMPTS.md).

## Project structure

```
burnlist/       Python: read the feeds, build and check the store, serve the app, guard the data
web/src/
  rules/        the Fearless rules engine
  stats/        counts and Wilson intervals over a window of games
  plan/         the series plan: saving, exporting, checking a file
  data/         loading and checking the store; champion, team and player names
  ui/           the React screens and their tested decisions
tests/          Python tests, on made-up feeds only
hosting/        the hosted board: its build, the bar above the app, the check for GRID data
docs/           guides, diagrams, screenshots, an example plan, the JetBrains log
video/          the source of the demo video
```

## Tests

```powershell
.venv\Scripts\python -m pytest            # 49 tests
.venv\Scripts\python -m pytest hosting    # 12 tests of the hosted build
.venv\Scripts\python -m burnlist check    # fails if any data file is tracked by Git
cd web
npm test                                  # 258 tests
npm run build                             # type-check and build
```

In PyCharm, `Burnlist: build`, `serve`, `tests` and `check` are shared run configurations. More in [DEVELOPMENT](docs/DEVELOPMENT.md).

## Documentation

| For | Read |
|---|---|
| Coaches and analysts | [User guide](docs/USER_GUIDE.md) · [Method and limits](docs/METHOD.md) |
| Developers | [Architecture](docs/ARCHITECTURE.md) · [Development](docs/DEVELOPMENT.md) · [Rules for coding agents](AGENTS.md) |
| Judges | [Judge guide (PDF)](docs/judge-guide/Burnlist-judge-guide.pdf) · [AI workflow story](AI_SHOWCASE.md) · [JetBrains log](docs/JETBRAINS.md) · [Every Air prompt](docs/air/PROMPTS.md) · [Design](docs/superpowers/specs/2026-12-14-burnlist-design.md) · [Devpost text](docs/DEVPOST.md) |

## Licence

- **Code:** [MIT](LICENSE). It does not cover the GRID data.
- **Match data:** provided by GRID, licensed for this hackathon only. It may not be redistributed or used commercially. This repository and the hosted board contain no GRID data and no file built from it, and `python -m burnlist check` guards against committing one. The docs quote a few aggregate counts as results of the project, for example the build summary above.
- **Champion names** are used as names only; no Riot Games artwork is included.

League of Legends is a trademark of Riot Games, Inc. This project is not endorsed by Riot Games, GRID, Cloud9 or JetBrains.
