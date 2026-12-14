# Burnlist: a Fearless Draft organizer for League of Legends coaching staff

Design, 2026-12-14, approved by the owner the same day.

## Intent

Under Fearless Draft, a champion picked in one game of a series cannot be picked again in that series. Coaches
now plan a Bo3 or Bo5 as a whole: which comfort picks to spend early, which to save, and what the opponent will
still have left in game 3, 4 or 5. Today that lives in spreadsheets and notes that are slow to update between
games, when there are only a few minutes.

Burnlist is a draft board for one series. Before the series a coach plans every game and scouts the opponent's
draft habits from real GRID match data. Between games the coach enters the draft that was just played; the board
applies the Fearless rule, greys out the burned champions, flags any later plan that is no longer possible, and
shows each opposing player's remaining champion pool from the data.

Entry for the Cloud9 x JetBrains "Sky's The Limit" Hackathon 2026, Category 2 (League of Legends), following the
"Modular Draft Organizer supporting Fearless Draft rules" blueprint. It is the owner's second entry and must be
substantially different from the first (Sightline, a VALORANT opponent-scouting report): Burnlist is an
interactive planning tool for a series, not a report, for a different game, with new code.

Who uses it: the head coach or analyst of a pro, academy or collegiate team. GRID data is optional: without it the
board, rules and plans still work with manual entry; the scouting panels need the data.

## Goals

1. Plan a series: format (Bo1, Bo3, Bo5), rule set, both teams, side per game, and a draft plan per game.
2. A modular rules engine: hard Fearless, soft Fearless, standard draft, and an option that resets the burned list
   for the last possible game. Rules are data, not code paths spread through the UI.
3. Between-games mode: enter a full 20-action draft fast by keyboard (target: under 60 seconds for someone who
   knows the champions), then see burned champions, plan conflicts and remaining pools at once.
4. Scouting from GRID data, every rate with its count and a Wilson 95% interval, small samples labelled:
   ban priority by phase, first-pick choices, each player's champion pool, and Fearless depth (which game number
   each champion tends to appear in; what a player picks once their most-played champions are burned).
5. Replay a real series from the data game by game, so a judge sees the burned list grow without typing anything.
6. Plans saved locally and exported or imported as a file, so staff can share them instead of a spreadsheet.

## Non-goals

- Macro scouting (objective timing, jungle paths, positions). The feed has positions only on event states.
- Win prediction, draft "scores" or recommendations presented as fact. Burnlist shows what was played and counts.
- Accounts, multi-user live sync, a hosted public site (the data licence makes hosting aggregate stats an open
  question; the plan is a judge-run local build).
- Connecting to the game client or Riot APIs.

## Anti-goals (failure even if it works)

- Slower than paper between games.
- Any rate shown without its count, or correlation worded as cause.
- Looking or reading like a VALORANT-scouting-report clone.
- GRID data, or anything derived from it, committed to git.

## Constraints

- GRID data licence: data and derived files never committed; hackathon use only. Data is read from
  `STL_DATA_DIR` (default `../stl-hackathon-2026-grid-starter`); everything built from it goes to git-ignored
  `.cache/`. A `python -m burnlist check` command fails if any data file (`.zst`, `.jsonl`, `.sqlite`, `.parquet`,
  the store, anything under `.cache/`) is tracked; run it before every commit.
- No language model anywhere in the analysis path. Text in the app is templates filled with counts.
- Tests use synthetic inputs only (made-up team, player and game IDs; champion names may be real, they are public).
- Deadline 2027-01-13 02:00 GMT+7. Solo entrant. Built with a JetBrains tool: PyCharm with JetBrains Air
  (Claude Agent); Air use is recorded only once it has happened.
- Python 3.14 (stdlib `compression.zstd`), Node for the front end. Windows is the owner's platform; the README must
  work on macOS/Linux too.

## Facts about the data (read 2026-12-14)

- 745 LoL series, 1741 games: LCK, LEC, LTA North/South/Cross-Conference 2025; LEC, LCS 2026. 44 games have
  `session_valid = False`. Series 2885343 has two feed sessions; session 1 holds the real result.
- Every game's final state has `draftActions`: 20 entries with `sequenceNumber`, `type` (ban/pick),
  `drafter.id` (team) and `draftable` (champion id and name). Order seen in all three games checked:
  `B-ban R-ban B-ban R-ban B-ban R-ban | B-pick R-pick R-pick B-pick B-pick R-pick | R-ban B-ban R-ban B-ban |
  R-pick B-pick B-pick R-pick` (the standard tournament draft).
- In 469 multi-game series (meta/rosters.csv, session 1) only 5 have a champion used twice, so the data is hard
  Fearless almost throughout. The ingest reports those 5; it does not hide them.
- Players in a team's state appear in an order that looked like top, jungle, mid, bot, support in the games
  checked. Not yet verified across the data (see "Left to the builder").
- `meta/` CSVs give games (winner, sides, patch, start time), rosters (player, champion, side) and team names
  with earlier names. Team IDs are stable; names change (use IDs).

## Approaches considered

- **A. Local web app with a separate data build (chosen by the owner).** A Python command reads the feeds and
  builds a compact draft store into `.cache/`; a React + TypeScript app runs in the browser with no network,
  holding the rules engine and the scouting calculations; a tiny Python server serves the built app and the
  store. Fast and offline between games, parts cleanly separated and testable. No multi-user sync.
- **B. Kotlin Compose desktop app in IntelliJ IDEA.** Strongest JetBrains story and clearly different tech, but
  much slower for one person in four weeks, and judges would need a JDK.
- **C. FastAPI server computing results, like Sightline.** Adds a server the between-games use does not need and
  looks structurally like the first entry. Dropped.

**Refinement of A (agreed by the owner, 2026-12-14):** the approach as first described put the counting in Python.
Coaches need to change the scouting window (event, date range, patch) and see numbers update at once, and the
whole draft store is small (about 1741 games x 20 actions). So Python normalises and validates the data into one
store, and the counts and Wilson intervals are computed in TypeScript from it, tested with Vitest. Python keeps
ingest, store invariants and the data check, tested with pytest on synthetic feeds.

## Design

### Parts

| Part | Language | What it does | Tested by |
|---|---|---|---|
| `burnlist/ingest` | Python | Stream each feed, take each session's final full state, extract games, sides, winner, patch, 20 draft actions, the 10 players and their champions; skip invalid sessions (counted, reported). | pytest, synthetic feeds |
| `burnlist/store` | Python | Write `.cache/store.json` (games, drafts, rosters, teams, players, champions, build info). Check invariants: 20 actions in the standard order (or report deviations), picks match rosters, Fearless violations per series listed. | pytest |
| `burnlist/cli` | Python | `build` (data to store), `serve` (static app + store on 127.0.0.1), `check` (fails if a data file is tracked). | pytest |
| `web/src/rules` | TypeScript | The rules engine (below). Pure functions, no UI. | Vitest |
| `web/src/stats` | TypeScript | Counts and Wilson intervals over a filtered set of games. Pure functions. | Vitest |
| `web/src/ui` | React + TS | Series setup, plan board, between-games entry, scouting panels, series replay. | Vitest for logic-bearing components; manual check in a browser |

The store is served by the local server at a fixed path; it is never copied into `web/public` or `web/dist`.

### Rules engine

A rule set is a plain object, for example `{ fearless: "hard" | "soft" | "off", resetOnFinalGame: boolean,
format: 1 | 3 | 5, draftOrder: standard }`. Given the rule set and the drafts of the games already played, the
engine answers:

- `unavailable(team, gameNumber)`: the champions that team cannot pick in that game, each with the reason
  ("picked by Team X in game 1").
  - hard: every champion picked by either team in earlier games.
  - soft: champions this team picked in earlier games.
  - off: none.
  - resetOnFinalGame: the list is empty in the last possible game (game 3 of a Bo3, game 5 of a Bo5).
- `validate(draft)`: within one game, no champion banned or picked twice, actions follow the draft order, picks
  are not unavailable. Burned champions cannot be banned either (my call: in Fearless they are out of the pool;
  a ban on them would be wasted). Missing bans (a team skips a ban) are allowed and shown as "no ban".
- `planConflicts(plans, playedDrafts)`: for our team's plan, every planned ban or pick in a later game that is now
  unavailable, and every champion we planned to pick in more than one game under Fearless ("you planned Azir in
  games 2 and 3"). Under hard Fearless an expected opponent pick in an earlier game also makes our later plan of
  that champion a conflict, marked "if they pick it in game N".

Bans never burn a champion. Side per game is set by the user (league side-selection rules differ).

### Screens

1. **Series setup.** Pick our team and the opponent (from the store, or type names for manual use), format, rule
   set. One team is marked "us"; scouting panels default to the other. Sides per game editable.
2. **Plan board** (the main screen; agreed by the owner: our team, with an optional expected row for the opponent).
   One column per game. Each column holds our planned bans (up to 5), our planned picks per role with backups, and
   notes; below them an optional "expected from the opponent" row of champions the coach thinks they will take,
   so the coach can see what that would burn. A strip across the top: the burned list for each team, growing game
   by game. Conflicts are checked for our plan only and shown in place with the reason; an expected opponent pick
   that is already burned is shown greyed with the reason, not as a conflict.
3. **Between-games entry.** The 20 slots in draft order; type to search champions, Enter to fill, slots advance
   automatically, Backspace undoes. Unavailable champions do not appear in search (they are listed below with the
   reason). Saving the game updates the board.
4. **Scouting panel** (beside the board, for the opponent; can switch to own team). Window filter: events, date
   range, patches. Panels:
   - Ban priority: for the first three bans on each side, the champions most often banned by this team, with
     "banned in N of M games (x%, 95% interval a to b)".
   - First pick: champions taken with the team's first pick on blue side.
   - Player pools: per player, champions played in the window, games and wins, sorted by games.
   - Fearless depth: per player, in which game number of a series each champion was played; and picks made in
     game 3 or later.
   - Remaining pool: per opposing player, their pool minus champions burned so far in this series. Worded "has
     played in the data", never "will pick".
   Samples under 10 games are marked "small sample".
5. **Replay a real series.** Choose a series from the store; step through its games; the board fills with the
   real drafts and the burned list grows. This is the demo path and needs no typing.

Plans live in browser storage and can be exported and imported as a JSON file. No GRID-derived numbers go into an
exported plan (only the user's own picks and notes), so a plan file is safe to share.

### Players and lineups (my call)

- A player's champion pool counts every game that player played in the window, for any team: the pool belongs to
  the player, and 2026 rosters changed (a pool limited to one team would be near-empty after a transfer). Each pool
  row can show which team the games were for.
- The opposing lineup defaults to the five players of that team's most recent game in the store, and the user can
  swap any of them for another player in the store or a typed name (no pool then).

### Judges and the data

Judges get the GRID data from the official starter repository (its README says so), so the judge path is: clone the
data next to the project, `build`, `serve`. The README also covers running with no data (manual board only), and
the demo video shows the data-backed path.

### Champion list without GRID data

A list of champion names is bundled in the repo (public names, written into the code, not taken from the GRID
files), merged at runtime with any names found in the local store. Identity of a champion is its name.

### Demo (60 seconds)

Replay a 2026 LCS series with Cloud9 Kia: the plan board with the opponent's ban priority and player pools; step
to game 2 and 3, the burned list grows and a game-3 plan lights up a conflict; open the opposing top laner's
remaining pool, shrunk to the champions he has played that are still free; then enter one draft by keyboard to
show between-games speed.

## Left to the builder

- Verify across all games that players appear in role order (top, jungle, mid, bot, support). If it holds in
  nearly all games, use it as the role and report exceptions; if not, show pools per player without roles. Either
  way the store build reports what it found.
- Visual design, layout details, component library (or none), state management.
- Exact store schema and file layout, as long as it carries the facts above and a build-info block (when built,
  from which data folder, counts of games kept and skipped).
- How the local server is implemented (stdlib `http.server` is enough).
- Whether a few logic-heavy React components get tests beyond the pure rules and stats functions.

## Repo and process

- New folder `E:\1Hackathon2026\burnlist` with its own `git init`; nothing in `cloud9-hackathon` is touched.
- `AGENTS.md` with the house rules (never commit data, never invent data, never claim a tool or result that did
  not happen, counts with every rate, correlation not cause, no model in the analysis path, run all tests before
  calling work done).
- `.gitignore` covering the data and `.cache/`; `python -m burnlist check` before every commit.
- README a judge can follow: install, point at the data, build the store, serve, open the browser; and how to use
  it without GRID data.
- Later (not this session): JetBrains Air prompts and a dated log of Air sessions, `AI_SHOWCASE.md`, demo video.
