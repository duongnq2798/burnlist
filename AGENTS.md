# Rules for coding agents in this repository

Burnlist is a Fearless Draft organizer for League of Legends coaching staff: plan a series, scout the opponent's
draft habits from official GRID match data, and track burned champions between games. These rules apply to any
agent (JetBrains Air, Junie, Claude Agent, Codex) and to people.

## Never

- **Commit GRID data or anything derived from it**: `.zst`, `.jsonl`, `.sqlite`, `.parquet`, `.duckdb`, the
  store (`.cache/store.json`), anything under `.cache/`, or the sibling `stl-hackathon-2026-grid-starter/` folder.
  The data licence forbids redistribution. Run `python -m burnlist check` before every commit; it fails if a data
  file is tracked. Stage files by name, never `git add -A` or `git add .`.
- **Publish a hosted build that did not come from `hosting/build_site.py`**: it is what checks the files for GRID data.
- **Invent or simulate data and present it as real.** Tests use synthetic feeds and stores with made-up IDs
  (`T-ALPHA`, `P-A1`); the app shows only counted games.
- **Claim a tool, test or result that did not happen**, in code comments, docs or commit messages.
- Put a language model anywhere in the analysis path. Text with numbers is a template filled with counts.

## Always

- Every rate carries its count, its total and a Wilson 95% interval; totals under 10 are labelled "small sample";
  a total of 0 shows "no games".
- Correlation is called correlation. Pools are "played in the data", never "will pick".
- Run the Python tests (`python -m pytest`), the frontend tests (`cd web && npm test`) and the frontend build
  (`cd web && npm run build`) before calling work done.
- Docs state numbers printed by `python -m burnlist build`, not numbers from memory.

## Layout

| Path | What |
|---|---|
| `burnlist/feed.py`, `burnlist/extract.py` | stream GRID feeds, take each session's final state, extract games and drafts |
| `burnlist/store.py`, `burnlist/invariants.py` | build `.cache/store.json`, report draft-order deviations, Fearless violations, roster slot stability |
| `burnlist/serve.py` | local server for the built app and the store (127.0.0.1 only) |
| `burnlist/check.py` | the data guard |
| `web/src/rules/` | the modular Fearless rules engine (pure functions) |
| `web/src/stats/` | counts and Wilson intervals over a window of games (pure functions) |
| `web/src/plan/`, `web/src/data/` | series plan model, local storage and export, champion list, store types |
| `web/src/ui/` | React screens |
| `hosting/` | the hosted board: `build_site.py` copies the built app unchanged, adds a bar above it, and refuses GRID data |
| `tests/` | pytest suite, synthetic inputs only (`tests/feedkit.py` builds feeds) |
| `docs/superpowers/` | design and implementation plans |
| `docs/diagrams/`, `docs/screenshots/`, `docs/cover/`, `docs/judge-guide/` | pictures and the judge guide PDF, each made by the script in its folder; screenshots use made-up teams and no GRID data |
| `docs/examples/` | a made-up plan to import, no GRID data |
| `docs/DEVPOST.md` | the text on the Devpost page; change both together |

## Run

```powershell
.venv\Scripts\python -m burnlist build      # reads $env:STL_DATA_DIR or ..\stl-hackathon-2026-grid-starter
.venv\Scripts\python -m burnlist serve      # http://127.0.0.1:8770
.venv\Scripts\python -m pytest
.venv\Scripts\python -m burnlist check
```
