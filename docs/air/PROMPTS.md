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
