# Architecture

How Burnlist is put together, and why. For what is counted and how, see [METHOD](METHOD.md). For commands, see [DEVELOPMENT](DEVELOPMENT.md).

## The system

<img src="diagrams/system-architecture.svg" width="100%" alt="System architecture: GRID feeds are read once by the build command into a local JSON store; a local server gives the app and the store to the browser; plans stay in browser storage and can be exported as a file.">

There are two parts. The Python side reads the match files once and writes one file. The browser side does everything a coach sees: the rules, the warnings and the counts. Without the file, the browser side still works, by hand.

## The modules

<img src="diagrams/component-architecture.svg" width="100%" alt="Component architecture: React screens call rules, stats, plan and data; data loads the store from the Python server; Python modules read the feeds and build the store.">

| Where | Files | Job |
|---|---|---|
| `burnlist/` | `feed.py` | Reads a compressed feed as a stream and keeps each session's last full state |
| | `extract.py` | Turns those states into games: sides, winner, patch, 20 draft actions, rosters. Gives every skipped game one reason |
| | `invariants.py` | Works out who drafted first; checks draft order, repeated champions, picks against rosters and roster slots |
| | `store.py` | Runs the build over `lol/series.csv` and writes `.cache/store.json` through a temporary file, so a stopped build leaves the old store in place |
| | `serve.py` | The local server |
| | `check.py` | Fails if a data file is tracked by Git |
| `web/src/rules/` | `engine.ts`, `draftOrder.ts` | What is burned, problems in a draft, conflicts in a plan |
| `web/src/stats/` | `scouting.ts`, `wilson.ts` | Windows of games, ban and first-pick rates, pools, intervals |
| `web/src/plan/` | `model.ts`, `storage.ts`, `download.ts` | The plan, saving it, checking a file before it is used |
| `web/src/data/` | `store.ts`, `champions.ts`, `teams.ts`, `players.ts` | Loads and checks the store; matches what a coach types to names |
| `web/src/ui/` | `*.tsx` | The screens |
| | `draftFlow.ts`, `scoutWindow.ts`, `series.ts` and others | The decisions behind the screens, as functions with tests |

## From a feed to a rate

<img src="diagrams/data-flow.svg" width="100%" alt="Data flow: a GRID feed, its final state, games with a full draft, who drafted first, the draft store, a check in the browser, the games in the window, and a rate with its count.">

## Entering a draft

<img src="diagrams/sequence-diagram.svg" width="100%" alt="Sequence: for each slot, draft entry asks the rules engine what is burned and checks the draft. Enter saves it to the plan, which is stored in the browser, and the rules engine finds every later plan that no longer works.">

Nothing is cached or updated by hand. The plan is the only state. The burned list, the warnings and the pools are worked out from it each time it changes, so they cannot get out of step with each other.

## The local server

There is no API to speak of. The server listens on 127.0.0.1 only and answers `GET` and `HEAD`:

| Path | Answer |
|---|---|
| `/data/store.json` | The store, or 404 with `{"error": "no store; run python -m burnlist build"}` |
| A file of the built app | That file |
| Any other path | The app's page; 404 for a path that leads outside the app's folder |

## The hosted board

[burnlist.maatonbase.workers.dev](https://burnlist.maatonbase.workers.dev) serves static files only, with no server code. `hosting/build_site.py` makes them: it copies the built app unchanged and adds a bar that offers the example series and says what is missing. A small script answers the app's request for the store with "not found" inside the page, so the app runs as it does with no store. The build stops if a file does not belong, if an app file differs from `web/dist`, or if a value from the local store appears in a file.

## What is stored, and where

| What | Where | Notes |
|---|---|---|
| The draft store | `.cache/store.json` | About 2.9 MB. Built from GRID data, ignored by Git |
| The current plan | Browser storage, `burnlist.series.v1` | Saved on every change |
| The plan it replaced | Browser storage, `burnlist.series.previous.v1` | One plan, for **Bring it back** |
| A shared plan | A JSON file you export | Own plans and hand-entered games only |

The store has a `version`, a `build` report, `teams`, `players`, `series` and `games`. A game looks like this (made-up IDs):

```json
{
  "id": "G-1", "seriesId": "S-1", "number": 1, "patch": "15.1", "startedAt": "2030-01-01T10:00:00Z",
  "blue": "T-ALPHA", "red": "T-BRAVO", "winner": "T-ALPHA", "firstDrafter": "T-ALPHA",
  "draft": [{ "type": "ban", "team": "T-ALPHA", "champion": "Azir" }],
  "rosters": { "T-ALPHA": [{ "player": "P-A1", "champion": "K'Sante" }] }
}
```

The app checks every field it reads before it counts anything, and names the first problem it finds, such as `games[3].draft[0].team is not a string`. A plan file gets the same treatment. Its games must also fit together: no game twice, and each between the plan's two teams.

## Decisions and their cost

| Decision | Why | What it costs |
|---|---|---|
| Runs on the coach's machine | The GRID licence forbids publishing the data or anything derived from it. It also keeps a team's plans private | The hosted board has no scouting or replay |
| The board works without data | The rules and the plan are the core; a team may have no GRID access | Two modes to test |
| Counting in the browser | A coach changes the window and sees new numbers at once. The store is small enough | The first load reads the whole store |
| One rules engine | The board, draft entry and the pools cannot disagree about what is burned | Every rule has to fit one function |
| Drafting order kept apart from side | In 238 games the red side drafted first | One more setting per game |
| Python's standard library only | Nothing to install in order to run; 3.14 reads Zstandard | A recent Python is required |
| Counts, not a recommendation | A coach can check a count | Burnlist does not say what to pick |

Two other approaches, a Kotlin desktop app and a server that computes results, were weighed in the [design](superpowers/specs/2026-12-14-burnlist-design.md).

The diagrams are drawn by [`docs/diagrams/build_diagrams.py`](diagrams/build_diagrams.py); see [DEVELOPMENT](DEVELOPMENT.md#diagrams-and-screenshots).
