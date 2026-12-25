# Development

For anyone changing the code. Install Burnlist as in [Run it](../README.md#run-it), and read [AGENTS.md](../AGENTS.md): its rules apply to people and to coding agents.

## Commands

From the repository folder. On macOS or Linux, use `.venv/bin/python`.

| Command | What it does |
|---|---|
| `.venv\Scripts\python -m burnlist build` | Reads the GRID LoL feeds into `.cache/store.json` and prints what it found |
| `.venv\Scripts\python -m burnlist build --data <folder>` | The same, from another folder |
| `.venv\Scripts\python -m burnlist serve` | The built app and the store at `http://127.0.0.1:8770`; `--port` changes the port |
| `.venv\Scripts\python -m burnlist check` | Fails if a data file is tracked by Git |
| `.venv\Scripts\python -m pytest` | Python tests |

In `web/`:

| Command | What it does |
|---|---|
| `npm run dev` | The app with hot reload. It asks port 8770 for the store, so keep `serve` running |
| `npm test` | TypeScript tests (Vitest) |
| `npm run build` | Type-check, then the build in `web/dist/` that `serve` uses |

In PyCharm, `Burnlist: build`, `serve`, `tests` and `check` are shared run configurations. They use the project interpreter: choose the `.venv` above under Settings → Python Interpreter.

## Tests

49 pytest tests and 258 Vitest tests in 20 files. None needs GRID data: `tests/feedkit.py` writes feeds in GRID's format with made-up IDs, and `web/src/stats/fixture.ts` is a small made-up store.

The components have few decisions of their own. What a key does, what a notice says and where focus goes are functions beside them (`draftFlow.ts`, `format.ts`, `popupFocus.ts`), tested without a browser. After a change that shows, also try it in the app by keyboard, at laptop and phone width.

## Changing something

- **A draft rule:** `web/src/rules/engine.ts`. Start with `unavailable`; the board, draft entry and the pools all use it.
- **A scouting number:** `web/src/stats/scouting.ts`. Return a `Rate`, so the count, the total and the interval stay together, and describe it in [METHOD](METHOD.md).
- **The store:** change `burnlist/store.py` and the check in `web/src/data/store.ts` together, and raise the version if old stores no longer fit.
- **The plan:** `web/src/plan/model.ts`, with its check in `storage.ts`. Plans saved in browsers and files must still open.

## The hosted board

```powershell
cd web
npm run build
cd ..
.venv\Scripts\python hosting/build_site.py         # makes hosting/site and checks it for GRID data
.venv\Scripts\python -m pytest hosting             # 12 tests, with a made-up app and store
npx wrangler dev -c hosting/wrangler.jsonc         # look at it locally
npx wrangler deploy -c hosting/wrangler.jsonc      # publish (the owner's Cloudflare account)
```

Build it on a machine that has the store (`.cache/store.json`): without one there is nothing to search the files for, and the script says so.

## Before you commit

```powershell
.venv\Scripts\python -m pytest
.venv\Scripts\python -m burnlist check
cd web
npm test
npm run build
```

Stage files by name. Never commit GRID data, anything built from it, or a screenshot that shows it. `check` finds data files; it cannot find a screenshot.

## Diagrams and screenshots

The diagrams are drawn by a script, so they can be changed and reviewed like code:

```powershell
cd docs/diagrams
npm ci                                  # the fonts
pip install fonttools brotli playwright
playwright install chromium
python build_diagrams.py --png
```

It stops if text leaves its box, if two things overlap, or if a line crosses a box it does not belong to. Look at the result anyway.

`python docs/screenshots/capture.py`, from the repository folder, takes the app screenshots. It starts the app with no store and loads `docs/examples/example-plan.json`, so they hold no GRID data.

`python docs/judge-guide/build_guide.py` (also needs `pip install markdown`) puts the guides into one PDF for the judges, and `python docs/cover/cover.py` renders the Devpost thumbnail. Run the first again after changing a guide or `docs/DEVPOST.md`.
