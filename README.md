# Burnlist

A Fearless Draft organizer for League of Legends coaching staff.

Under Fearless Draft, a champion picked in one game of a series cannot be picked again in that series. A Bo3 or
Bo5 is planned as a whole: which comfort picks to spend early, which to save, and what the opponent will still have
in game 3, 4 or 5. Burnlist is the draft board for that:

- **Plan the series.** One column per game: our bans, our picks per role with backups, the picks we expect from
  the opponent, notes. A plan that is no longer possible is flagged in place, with the reason ("Azir was picked by
  the opponent in game 1", "you planned Ahri in games 4 and 5", "if they pick Azir in game 1, it is gone for game 2").
  Once a game's draft is entered, its plan stays under the draft for reading, to compare with what was played.
- **Enter a draft between games by keyboard.** Twenty slots in draft order: type, Enter, next slot. Burned
  champions are left out of the search and listed with the reason.
- **Scout the opponent from official GRID match data.** Their bans when drafting first and second, their first
  picks, and each player's champion pool, with what is still free after the games already played. Every rate
  shows its count and a Wilson 95% interval, and samples under 10 games are labelled.
- **Replay a real series** from the data, game by game, and watch the burned list grow.
- **Modular rules**: hard Fearless (picks burn for both teams), soft Fearless (for the team that picked), standard
  draft, and an option that clears the burned list for the last possible game.

Built for the Cloud9 x JetBrains "Sky's The Limit" Hackathon 2026, Category 2 (League of Legends), on the
"Modular Draft Organizer supporting Fearless Draft rules" blueprint.

**Demo video (2:33):** https://youtu.be/Fcey_B5Mzmw

## Requirements

- Python 3.14 or newer (the standard library reads the `.zst` feeds; no other Python packages are needed to run)
- Node.js 20 or newer, to build the web app
- Optional: the GRID data starter repository, for scouting and replay

## Install and run

```powershell
git clone https://github.com/duongnq2798/burnlist.git
cd burnlist
python -m venv .venv
.venv\Scripts\python -m pip install -e ".[dev]"     # macOS/Linux: .venv/bin/python
cd web
npm install
npm run build
cd ..
```

### With the GRID data (scouting and replay)

Clone the official data next to this folder, as the starter repository's README describes, so the layout is:

```
hackathon/
├── stl-hackathon-2026-grid-starter/   ← the GRID data (never copied into this project)
└── burnlist/
```

Only its `lol/` folder is needed (`git sparse-checkout set lol meta` in a sparse clone). Then:

```powershell
.venv\Scripts\python -m burnlist build     # about 3–4 minutes: streams all 745 LoL series
.venv\Scripts\python -m burnlist serve     # open http://127.0.0.1:8770
```

If the data lives somewhere else, set `STL_DATA_DIR` or pass `--data <folder>` to `build`. The build writes one
file, `.cache/store.json`, which git ignores. The server listens on 127.0.0.1 only.

### Without the data

Skip `build` and run `serve`. The board, the rules, draft entry and plan files all work by hand; scouting and
replay are hidden.

### In PyCharm

Shared run configurations: `Burnlist: build`, `Burnlist: serve`, `Burnlist: tests`, `Burnlist: check`. They run with
the project interpreter, on Windows, macOS and Linux alike; set it to the `.venv` created above (Settings → Python
Interpreter → Add Interpreter → Existing).

## A 60-second tour

1. **Replay a real series**, type a team (for example Cloud9), choose a series and the side to see it from.
2. The scouting panel shows the opponent's bans and first picks with counts and intervals, and each player's pool,
   counted from the games played before that series (one button counts every game in the data).
3. Press **Show the real game 1**, then 2 and 3: the burned list grows, the pools strike out what is gone, and the
   count of champions still free goes down.
4. In a later game's plan, put the same champion as a main pick in two games: the conflict appears at once.
5. **Enter game N draft** and type a few champions with Enter: burned champions are not offered.
6. **Export plan** writes a JSON file of your own plans and hand-entered games to share with your staff. Games
   replayed from GRID data are left out of the file.

## What the data build found

`python -m burnlist build` on the GRID LoL data (745 series) printed:

- 1684 games kept, 57 games skipped: 44 in sessions GRID marked invalid and not kept from another session, 8 whose
  draft has 19 actions, 5 with 18. Each skipped game is counted once.
- No champion was picked twice in a series in the kept games, which is consistent with hard Fearless throughout.
- In 238 games, all in LCS and LEC 2026, the team on red side made the first ban and pick. Burnlist therefore
  tracks who drafts first separately from the side, and its rules and scouting follow the drafting order.
- 2 games differ from the standard draft order in one pair of actions; they are kept and listed in the store's
  build report.
- A player sits in the same roster slot in 72.39% of player-games, so roster order is not a reliable role; the
  app shows pools per player, without roles.

## How the numbers are made

- Counts come from the games in the chosen window (events, dates and patches), set separately for each team. Nothing is predicted: a pool is "played
  in the data", never "will pick".
- Every rate has its count, its total and a Wilson 95% interval. Under 10 games it is marked "small sample".
- No language model is involved anywhere; all text with numbers is a template filled with counts.

## Development

```powershell
.venv\Scripts\python -m pytest            # Python tests, synthetic feeds only (tests/feedkit.py)
cd web; npm test; npm run build           # TypeScript tests (Vitest) and type-check + build
.venv\Scripts\python -m burnlist check    # fails if any data file is tracked by git
```

During frontend work, `npm run dev` in `web/` serves the app with hot reload and proxies `/data` to
`python -m burnlist serve` on port 8770.

Design and plan: `docs/superpowers/specs/2026-12-14-burnlist-design.md`,
`docs/superpowers/plans/2026-12-14-burnlist-v1.md`. Rules for coding agents: `AGENTS.md`.

How it was built with AI, and what went wrong: [AI_SHOWCASE.md](AI_SHOWCASE.md). Every JetBrains Air session and its
review: [docs/JETBRAINS.md](docs/JETBRAINS.md).

## Licence

The code is released under the MIT licence: see [LICENSE](LICENSE). It does not cover the GRID data.

## Data licence

The GRID match data is licensed for this hackathon only: it may not be redistributed or used commercially. This
repository contains no GRID data and no file built from it; the store is built locally from your own copy and
git-ignored, and `python -m burnlist check` guards against committing it. The docs quote a few aggregate counts
as results of the project (for example the build summary above). Match data is provided by GRID. League of
Legends is a trademark of Riot Games, Inc. This project is not endorsed by Riot Games.
