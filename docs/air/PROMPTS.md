# Prompts for the Air agent

The prompts written for the Claude Agent in JetBrains Air (PyCharm), word for word. Each is pasted by the owner
into Air with this repository open. What happened in each session is recorded in `docs/JETBRAINS.md`.

Burnlist v1 (commits up to `3e66665`) was built by Claude Code in the Claude desktop app, outside JetBrains
tools. The issues below are the minor findings its final review left open.

---

## Air 1: draft-entry keys, malformed feeds, rolled-back games, skip counts (written 2026-12-14)

```
Read AGENTS.md and README.md first. This repository is Burnlist, a Fearless Draft organizer for League of
Legends coaching staff. Python package burnlist/ builds a store from licensed GRID feeds; web/src is the
React + TypeScript app. The rules in AGENTS.md apply to everything below: synthetic data only in tests
(tests/feedkit.py for feeds, web/src/stats/fixture.ts for the store), never commit GRID data or anything
derived from it, never claim a test or result that did not happen.

Fix the four open issues below, in this order, one commit each. Work test-first: for each issue write the
test that reproduces it, run it and watch it fail, then make it pass.

Commit rules for every commit:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, *.zst, *.jsonl, store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. Draft entry keyboard flow (web/src/ui/DraftEntry.tsx).
   a. When all 20 slots are filled the search box disappears, so Enter no longer does anything. Make Enter
      save the draft when every slot is filled and nothing blocks saving (same rule as the Save button).
   b. Escape closes the overlay and throws away what was typed, without asking. If the draft differs from
      what the overlay opened with, ask before discarding (an in-page confirm, not window.confirm); if
      nothing changed, close at once.
   c. "No ban" stores null in the slot, the same as an empty slot, so Backspace jumps over it and clears
      the real choice before it. Backspace must step back one slot at a time, including a "no ban" slot.
      Keep PlayedGame.actions as (string | null)[20]: saved plans and exported files depend on that shape,
      so track which slots were deliberately left empty inside the overlay's own state.
   d. A draft with empty pick slots can be saved, and the game then counts as played. Allow Save (button
      and Enter) only when all ten picks are filled; bans may stay empty. When Save is not allowed, say
      why next to the button ("3 picks still empty").
   Put the decision logic in pure functions you can test with vitest (the test environment is node, with
   no DOM), and keep the component thin.

2. A malformed feed stops the whole build (burnlist/feed.py, burnlist/extract.py, burnlist/store.py).
   One line that is not valid JSON, a corrupt zstd frame, or a draft action whose drafter or draftable is
   null raises an exception, and the 3-4 minute build ends with no store written. Instead:
   - a bad JSON line is skipped, and the series records how many lines were skipped;
   - a feed that cannot be read at all is skipped with the reason "feed unreadable";
   - a game with a null drafter or draftable is skipped with the reason "draft action missing a team or
     champion".
   Every skip appears in build.skipped in the store and in the summary that python -m burnlist build
   prints. Add tests with synthetic feeds written by tests/feedkit.py (write a broken line or broken bytes
   into a temp file).

3. Rolled-back games (burnlist/extract.py, extract_series).
   A later valid session overrides an earlier one for the same game id ("later session wins"). But if a
   later valid session shows a game as not finished, the finished record from the earlier session is
   still kept. A game rolled back in a later session must be dropped, with the skip reason
   "rolled back in a later session". A game that is simply absent from a later session is not a rollback;
   keep it. Invalid sessions still never override anything. Add tests for all three cases.

4. Skip counts mix units (burnlist/extract.py, burnlist/store.py, README.md).
   "session invalid" is counted once per session, while the other reasons are counted once per game, and
   a game skipped in two sessions is counted twice. Make every entry in build.skipped one game, at most
   once per (series, game) pair: an invalid session records each of its games that is not kept from
   another session; a feed or session with no games at all records one entry with gameId null. The
   printed summary should say "games skipped" and list the reasons with game counts.
   Then rebuild the store from the real data with python -m burnlist build (it reads the data next to this
   folder; it takes a few minutes), and update the numbers in the README section "What the data build
   found" to the numbers the build actually printed. Do not change any other number in the README.

After the last commit, give me a short summary: the commits, the tests you added, the numbers the build
printed before and after issue 4, and anything you decided that this prompt did not tell you.
```

The agent made commits `b8fe017`, `62dbf9a`, `637908a` and `8801f81` from it.

---

## Air 2: keyboard focus after the discard question (written 2026-12-14)

```
Your Air 1 commits (b8fe017, 62dbf9a, 637908a, 8801f81) were reviewed outside the IDE: pytest 44 passed,
vitest 85 passed, the build and python -m burnlist check passed, the README numbers match the store you
built, and the new draft-entry keys work in the browser. One gap was found. Fix it in one commit.

Problem (web/src/ui/DraftEntry.tsx): after the discard question, keyboard focus is lost. Open a draft,
enter a champion, press Escape: "Discard the changes to game N?" appears and "Keep editing" has focus.
Press Escape again, or click "Keep editing": the question closes, but document.activeElement is now
<body>. Typing goes nowhere, and Escape and Enter no longer reach the overlay's onKeyDown, until the user
clicks back into the overlay.

Fix: when the question closes without discarding, put focus back where the user was: the search box when
a slot is open (cursor < 20), otherwise the dialog itself, so Enter still saves a full draft. Make the same
rule decide focus when the overlay opens and after every slot change, so there is one place for it.
Put that decision in a pure function in web/src/ui/draftFlow.ts, for example
focusTarget({ cursor, confirming }) returning "search" | "dialog" | "keep", and test it in
draftFlow.test.ts first (watch the test fail before you change the code). The test environment is node,
with no DOM, so keep the component's part to calling .focus() on the target.

Commit rules:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, *.zst, *.jsonl, store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

After the commit, give me a short summary: the commit, the test you added, and anything you decided that
this prompt did not tell you.
```

---

## Air 3: damaged store, HEAD requests, export timing, run configurations, README example (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 2 commit (6ed04ce) was reviewed outside the IDE and passed:
pytest 44, vitest 89, the build and python -m burnlist check, and focus returns to the search box in the
browser. This prompt covers five small open issues around loading the store, the local server, exporting a
plan, the run configurations and the README. Fix them in this order, one commit each. Work test-first: for
each issue write the test that reproduces it, run it and watch it fail, then make it pass. The rules in
AGENTS.md apply: synthetic data only in tests (web/src/stats/fixture.ts for the store, tests/feedkit.py for
feeds), never commit GRID data or anything derived from it, never claim a test or result that did not
happen.

Commit rules for every commit:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, *.zst, *.jsonl, store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. A damaged store is treated as no store (web/src/data/store.ts, web/src/App.tsx).
   isStore checks only the top level (version 1, games and series are arrays, build/teams/players exist).
   A store whose games have the wrong shape passes, and scouting then breaks or counts wrong. And when the
   check does fail, loadStore returns null, so the app says "No GRID store found", which sends the user
   looking for a file that is there.
   - Check every field the app reads: each game (id, seriesId, blue, red and firstDrafter are strings;
     number is an integer of 1 or more; winner, patch and startedAt are strings or null; draft is an array of
     { type: "ban" | "pick", team: string, champion: string }; rosters maps a team to an array of
     { player: string, champion: string }), each series (id, event, stage, scheduledStart are strings;
     format is a string or null), build.skipped is an array, and teams and players map strings to strings.
     The optional linesSkipped fields may be absent.
   - Replace isStore with a check that returns either the store or the first problem as a path and a short
     description, for example "games[12].draft[3].champion is not a string". Reject the whole store on the
     first problem: half a store would give counts that look right and are not.
   - loadStore returns one of: the store; "missing" (the server answered 404, or the request failed); or
     "damaged" with the problem. Add vitest tests for all three, replacing fetch with vi.stubGlobal (the
     test environment is node). The 404 case has no unit test today.
   - The app keeps today's notice for "missing". For "damaged" it says: "The GRID store could not be read
     (<problem>), so scouting and replay are off. Rebuild it with python -m burnlist build and reload."
   - The test store in web/src/stats/fixture.ts must pass the new check. If it does not, decide whether the
     fixture or the check is wrong, and say which in your summary. Do not loosen the check to fit.
   - Check once that the real store in .cache/store.json passes, for example with a temporary vitest file
     that reads it. Delete that file afterwards; it must not be committed. Report the result.

2. HEAD requests bypass the server's routing (burnlist/serve.py, tests/test_serve.py).
   Handler overrides do_GET only. A HEAD request goes straight to SimpleHTTPRequestHandler, so
   HEAD /data/store.json answers 404 even when the store exists, and HEAD on an app path such as
   /series/plan answers 404 instead of the app shell. Route HEAD through the same decisions as GET (store,
   path-traversal guard, single-page fallback, static files) and send the same status and headers with no
   body. Keep one place for the routing decision rather than copying it. Add tests for HEAD on the store
   (present and missing), on an app path, on a static file, and on a traversal path.

3. The export may be cancelled before it starts (web/src/App.tsx, download).
   download() calls URL.revokeObjectURL right after a.click(). Some browsers start the download after the
   click returns, so revoking at once can cancel it. Revoke the URL later (after a short timeout), and add
   the link to the document for the click, then remove it. Move the steps into a small function that takes
   its browser pieces as arguments (createObjectURL, revokeObjectURL, a way to make and click the link, a
   timer), so a vitest test in node can check that revoke happens only after the timer fires. Test the
   filename it builds too ("burnlist-<us>-vs-<them>.json", with unsafe characters replaced).

4. The run configurations work on Windows only (.idea/runConfigurations/Burnlist_*.xml, README.md).
   All four set SDK_HOME to $PROJECT_DIR$/.venv/Scripts/python.exe, which does not exist on macOS or
   Linux. Make them use the project's interpreter instead of a hard-coded path, so they run wherever the
   project interpreter is the .venv. Only .idea/runConfigurations/ is tracked; do not commit any other
   .idea file. After the change, run each of the four configurations in PyCharm and confirm it starts
   (build may be stopped once it has started reading feeds). Update the README "In PyCharm" section if it
   describes the interpreter.

5. The README example names a real team (README.md).
   The feature list shows the message "Azir was picked by LYON in game 1". Read as an example, it looks
   like a fact taken from the data. Write it with a generic team name instead (for example "the
   opponent"), and check the rest of the README for any other example that presents a real team or player
   as a fact the data did not produce. Change only examples; leave the numbers in "What the data build
   found" as they are.

After the last commit, give me a short summary: the commits, the tests you added, the result of checking
the real store against the new check, which run configurations you ran and what they did, and anything you
decided that this prompt did not tell you.
```
