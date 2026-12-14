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

## Air 4: scouting detail without tooltips, other teams in pools, any player in the lineup, out-of-order games (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 3 commits (a28a40c to a532627) were reviewed outside the IDE
and passed: pytest 49, vitest 105, the build and python -m burnlist check, the real store passes the new
store check, HEAD matches GET on the server, and the export revokes its link after the click. The four run
configurations were also started from PyCharm and work. This prompt covers four open issues: three in the
scouting panel and one in how played games are checked. Fix them in this order, one commit each. Work
test-first: for each issue write the test that reproduces it, run it and watch it fail, then make it pass.
The rules in AGENTS.md apply: synthetic data only in tests (web/src/stats/fixture.ts for the store), never
commit GRID data or anything derived from it, never claim a test or result that did not happen. Every rate
shown keeps its count and its 95% interval; pools are "played in the data", never "will pick".

Commit rules for every commit:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .idea/ files other than .idea/runConfigurations/, *.zst, *.jsonl,
  store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. Fearless depth and win rates are only in tooltips (web/src/ui/ScoutingPanel.tsx).
   In "Player pools", each champion row shows the champion and the games count. Its win rate with the
   interval and the game numbers it was played in ("game 1 ×2, game 3 ×1") are only in the row's title
   attribute. A tooltip cannot be reached by keyboard or on a touch screen, and screen readers often skip
   it, so the Fearless depth the spec asks for is in practice hidden.
   - Show both without hovering. Keep the panel compact: the pool list may stay short (the top 8), and
     detail may sit behind a control the user opens (for example one <details> per player), as long as
     that control works by keyboard.
   - The win rate keeps its count, total and interval, worded with formatRate as today, and the small
     sample mark when there are under 10 games.
   - Keep the per-game breakdown in game-number order and only for game numbers with a count.
   - Put the text building in a pure function next to formatRate (web/src/ui/format.ts) and test it in
     vitest, including a champion played in only one game number and one played in game 4 or 5.
   - Remove the title attributes that carried this information, so it is not said twice.

2. Pool rows do not say which team the games were for (web/src/ui/ScoutingPanel.tsx, format.ts).
   A pool counts every game the player played in the window, for any team (the spec's choice: rosters
   changed in 2026). playerPool already returns teams for each champion, but the panel never shows it, so
   games played for a previous team look like games for the team being scouted.
   - When any of the player's games in the window were for a team other than the one being scouted, show
     on each row that has such games which teams they were for, by display name (store.teams), with how
     many games for each. Rows whose games were all for the scouted team stay as they are.
   - playerPool returns teams without counts today. Extend it to return games per team, keep the total,
     and update its tests in web/src/stats/scouting.test.ts. Add a fixture player who played for two teams
     if the fixture has none; keep every name in the fixture made up.
   - Say in one line above the pools that rows note other teams, instead of the reader having to guess.

3. The opposing lineup can only be swapped for that team's own players (web/src/ui/ScoutingPanel.tsx).
   Each opposing player is a <select> listing players who have played for that team in the store. The
   spec says the user can swap any of them for any player in the store or a typed name, with no pool for
   a name the store does not know. A new signing who played for another team in the window cannot be
   chosen, and neither can a player who is not in the data at all.
   - Replace the select with an input that suggests store players as the user types (a <datalist> is
     enough) and still lets the user keep any text. It must work by keyboard.
   - Two players can share a display name. Make the suggestions tell them apart, for example by the team of
     the player's most recent game, and make sure choosing one stores that player's id.
   - Put the matching in a pure function, for example resolvePlayer(store, text): an id when the text
     matches one player's name or id (ignore case and surrounding spaces), the typed text itself
     otherwise. Test it in vitest: an exact name, a different case, an id, a shared name, an unknown name.
   - A typed name the store does not know shows "No games in the data for <name>." in place of the pool,
     and the rest of the panel keeps working.
   - The lineup is saved in the plan (opponentLineup, string[]). Check that a plan with a typed name still
     loads from browser storage and still exports, and that an exported plan holds no GRID-derived numbers.
   - "Use their latest lineup" keeps working.

4. Played games are checked only against earlier games (web/src/rules/engine.ts, web/src/ui/DraftEntry.tsx,
   web/src/ui/PlanBoard.tsx).
   validateDraft checks one game against the games before it, and the board shows problems only while a
   game is being entered. If game 2 is entered first and game 1 afterwards with a champion game 2 also
   picked, game 1 saves without a problem (no game came before it) and game 2 is never checked again. The
   same happens when an earlier game is edited after later games exist. Under hard or soft Fearless the
   series is then impossible and nothing says so. (The real data has no such series: the build found no
   champion picked twice in a series. This is about games the user enters or edits.)
   - Add a function in engine.ts that checks every played game of the series against the games before it
     and returns the problems per game number, using validateDraft so there is one set of rules.
   - On the board, a played game that now has problems shows them in that game's column, worded as
     validateDraft words them, with a way to open that game for editing. A game with no problems looks as
     it does today.
   - In the draft entry, keep today's checks for the game being entered. When saving it would give a later
     played game a problem, say which game and why before saving ("Game 2 would then have a problem: Azir
     was picked by <team> in game 1"). Do not block the save: the user may be fixing game 1 first. Keep
     this text in a pure function and test it.
   - Test in engine.test.ts: games entered in order (no change from today), game 2 entered before game 1
     with a shared pick (game 2 gets the problem, not game 1), an edit to game 1 that clears the problem,
     soft Fearless where only the same team's pick counts, Fearless off (no problems), and the final game
     reset when the rules reset it.
   - Do not change the burned list or planConflicts beyond what this needs.

After the last commit, open the app in a browser with the real store (python -m burnlist serve) and with
the synthetic fixture where the real store has no example, and check each change by keyboard: the pool
detail opens and reads correctly, a player with games for another team shows them, a lineup slot accepts a
player from another team and a made-up name, and the out-of-order case shows on the board. If you cannot
open a browser, say so instead of claiming it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how,
and anything you decided that this prompt did not tell you.
```

## Air 5: replayed games with out-of-order actions, first pick read by index (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 4 commits (9e8519c to 380aed5) were reviewed outside the IDE
and passed: pytest 49, vitest 136, the build and python -m burnlist check. In the browser, by keyboard, the
pool detail, the team notes, a lineup slot with a player from another team and with a made-up name, and the
out-of-order warning all worked. The review also replayed every series in the real store through
seriesProblems and found one problem, and that problem is wrong: it comes from an older bug that your new
check made visible. This prompt fixes that bug and one more place with the same assumption. Fix them in
this order, one commit each. Work test-first: for each issue write the test that reproduces it, run it and
watch it fail, then make it pass. The rules in AGENTS.md apply: synthetic data only in tests
(web/src/stats/fixture.ts for the store), never commit GRID data or anything derived from it, never claim a
test or result that did not happen.

Commit rules for every commit:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .idea/ files other than .idea/runConfigurations/, *.zst, *.jsonl,
  store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. Replayed games put out-of-order actions in the wrong slots (web/src/ui/series.ts).
   playedFromStore copies the GRID draft in sequence order into PlayedGame.actions:
   g.draft.map((a) => a.champion || null). Everywhere else, index i of actions means STANDARD_ORDER[i]
   (its type, and its team through teamAt). The store keeps each action's type and team, but this line
   drops them. The build report lists two games whose GRID order differs from the standard order
   (build.draftOrderDeviations): one has indices [11, 12], the other [0, 1].
   What the real data shows, for the game with [11, 12] (T1 vs KT Rolster, LCK Cup 2025, game 2): at index
   11 T1 bans Zyra and at index 12 T1 picks Jax; the rosters confirm T1 played Jax. The app therefore shows
   Zyra as T1's pick and Jax as a ban, the burned list holds Zyra instead of Jax, and since your Air 4
   check, game 3 shows "Zyra was picked by T1 in game 2", which the data contradicts. The game with [0, 1]
   has its first two bans the other way round, so the two bans are given to the wrong teams.
   - Place each store action in the standard slot that matches it. For each team and action type, the
     team's actions of that type, in GRID order, fill the standard slots for that team's drafting position
     and that type, in order. The team's drafting position comes from g.firstDrafter, as today.
   - When a game's actions do not fit the standard slots this way (a team has more or fewer actions of a
     type than the standard order gives it), keep today's sequence order for that game, so no champion is
     dropped, and say so in a comment. The real store has no such game; the test below is synthetic.
   - An empty champion (a ban GRID recorded without a champion) stays null in its slot, as today.
   - Tests in web/src/ui/series.test.ts, built from a fixture game copied and changed in the test (keep
     every name made up):
     - a game in standard order comes out exactly as today;
     - a game with the actions at 11 and 12 swapped (the second drafter bans before making its last pick
       of the first pick phase): the pick lands in slot 11 and the ban in slot 12;
     - a game with the actions at 0 and 1 swapped: each ban lands in its team's slot;
     - for every game in the fixture and for the two swapped games, each team's picks by teamAt equal the
       champions in that team's roster;
     - a series whose game 2 has the 11/12 swap and whose game 3 picks the champion banned at index 11:
       seriesProblems reports nothing for game 3, and picksByTeam lists the champion picked at 12;
     - a game whose counts do not fit keeps the sequence order and loses no champion.
   - Plans already saved in browser storage keep their games as they were saved; replaying the series again
     gives the corrected slots. Do not migrate saved plans.

2. The first-pick statistic reads the draft by index (web/src/stats/scouting.ts).
   firstPicks takes g.draft[6] as the first pick. It works in the real store today only because neither
   out-of-order game moves index 6. Take the first drafter's first pick instead: the first action in the
   draft with type "pick", counted when its team is the team being scouted and that team drafted first.
   - Search web/src and burnlist/ for any other place that reads a draft action by its position in the
     GRID list (draft[n], an index compared with STANDARD_ORDER) rather than by its type and team, and fix
     it the same way. Say in your summary what you found, including "nothing else".
   - Test in web/src/stats/scouting.test.ts with a fixture game where the first pick is not at index 6, and
     check that the existing firstPicks expectations do not change.

After the last commit:
- Replay every series in the real store through seriesFromStore and seriesProblems, with a temporary test
  or script that you delete before finishing (the real store is GRID-derived: never commit it or numbers
  read from it into a test). Report how many series have a problem. The expected answer is 0.
- Open the app in a browser with the real store (python -m burnlist serve), replay T1 vs KT Rolster from
  LCK Cup 2025 as either team, and check that game 2 shows Jax as T1's pick and Zyra as a ban, that going
  into game 3 Jax is burned and Zyra is not, and that game 3 shows no problem. If you cannot open a browser, say so instead of
  claiming it.

Then give me a short summary: the commits, the tests you added, the result of the real-store replay, what
you checked in the browser and how, and anything you decided that this prompt did not tell you.
```

## Air 6: burned champions in planned picks, scouting window of a replayed series (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 5 commits (1a5e7bc and d1a8644) were reviewed outside the IDE
and passed: pytest 49, vitest 144, the build and python -m burnlist check. A temporary replay of all 745 real
series through seriesProblems found no problem, exactly the two out-of-order games come out reordered, each
team's picks match its roster in every game, and firstPicks gives the same counts as before. In the browser,
T1 vs KT Rolster game 2 shows Jax picked and Zyra banned, and game 3 shows no problem.
The review then walked the README's 60-second tour on the real store (a 2026 LCS Bo5 replayed as Cloud9 Kia,
at 1366x768) and found two issues. Fix them in this order, one commit each. Work test-first: for each issue
write the test that reproduces it, run it and watch it fail, then make it pass. The rules in AGENTS.md apply:
synthetic data only in tests (web/src/stats/fixture.ts for the store), never commit GRID data or anything
derived from it, never claim a test or result that did not happen.

Commit rules for every commit:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .idea/ files other than .idea/runConfigurations/, *.zst, *.jsonl,
  store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. A burned champion typed into a planned main pick is ignored without a word (web/src/ui/ChampionPicker.tsx,
   web/src/ui/PlanBoard.tsx).
   After two replayed games, typing "Ezreal" (picked by Cloud9 Kia in game 1) into "game 3 top pick" and
   pressing Enter does nothing: ChampionPicker leaves burned champions out of its suggestions, so there is
   nothing to choose and no reason is shown. The typed text then stays in the box after Tab, so it looks
   chosen, but the plan holds null. The same champion typed into "Add game 3 ban" is accepted, shown struck
   through, and the column says "Ezreal was picked by Cloud9 Kia in game 1". The board treats the two boxes
   differently for the same fact.
   - Make the planned main pick behave like the planned bans: a burned champion can be chosen, it is shown
     struck through, and the column shows the conflict from planConflicts with its reason, worded as today.
   - In the suggestions of any plan box that knows the burned list, list burned champions after the free
     ones, each marked with the reason ("picked by <team> in game N"), so the user sees why before choosing.
     Free champions keep their order. Keep the suggestion text building in a pure function and test it.
   - Text typed into a plan box and not chosen is cleared when the box loses focus, as Escape does today, so
     the box never shows a champion the plan does not hold.
   - Do not change draft entry (web/src/ui/DraftEntry.tsx): a real draft still cannot take a burned
     champion, and its list of burned champions with reasons stays as it is.
   - Tests: the suggestion function (free champions first, then burned ones with their reason, a query that
     matches only burned champions, no burned list given); planConflicts reports a planned main pick that is
     burned (add the test if there is none).

2. The scouting panel of a replayed series counts games that came after it (web/src/ui/ScoutingPanel.tsx,
   web/src/App.tsx, web/src/stats/scouting.ts).
   When a series is replayed, the scouting window starts empty, so every rate, pool and "in game 3 or later"
   list counts all games in the store: the series being replayed and everything played after it. Replaying
   T1 vs KT Rolster from 24 January 2025 shows 109 games of KT Rolster; only 5 of them were played before that
   day, and the other 104 are that series and later ones. The
   panel therefore shows what the coach could not have known before that series, and the pools include the
   very games the user is stepping through.
   - When a series is replayed, set the window's end date, for both teams, to the day before the first game
     of that series (the day of its earliest startedAt), so the panel shows the games played before it.
     Above the counts, say so in one line, for example "Games before this series (24 Jan 2025), as a coach
     would have had them.", with a control that clears the end date to count every game in the store. The
     date input keeps showing the end date, and the user can change it as today.
   - When no game of the team falls before the series (the store's earliest events), show "No games of
     <team> before this series in the data." and keep the control that counts every game.
   - A plan that is not a replay (New series, an imported plan) keeps today's empty window.
   - The replayed series id or its date may live in app state or in the plan, but an exported plan must not
     carry it: the export holds only the user's own picks and notes, as the README says. Check this.
   - Put the date arithmetic in a pure function (for example windowBeforeSeries(store, seriesId)) and test
     it in vitest with the fixture: a series with earlier games of the team, the first series of the store
     (no earlier games), a series whose games start on different days (the earliest day counts), and a game
     with no startedAt.

After the last commit, open the app in a browser with the real store (python -m burnlist serve) and check by
keyboard: in a replayed series, a burned champion typed into a planned main pick shows its reason in the
suggestions and, once chosen, the conflict in the column; text left in a plan box is cleared on Tab; and the
scouting panel of T1 vs KT Rolster (LCK Cup 2025) counts only games before 24 January 2025 (5 games of KT
Rolster, a small sample), with the line that says so and the control that counts every game. If you cannot open a browser, say so instead of claiming it.
Leave the browser's saved plan as you found it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 7: exact champion name first, focus on the replay-window button (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 6 commits (1dee75a and c12c289) were reviewed outside the IDE
and passed: pytest 49, vitest 158, the build and python -m burnlist check. In the browser, on the real store
at 1366x768, replaying T1 vs KT Rolster (LCK Cup 2025): the scouting panel counted the 5 games of KT Rolster
before 24 Jan 2025 with the line that says so, "Count every game in the data" counted 109, a burned champion
in a planned pick showed its reason in the suggestions and the conflict once chosen, and text left in a plan
box was cleared on Tab. The browser's saved plan was left as it was. The review found two small issues in the
same two changes. Fix them in this order, one commit each. Work test-first where the change has logic: write
the test that reproduces it, run it and watch it fail, then make it pass. The rules in AGENTS.md apply:
synthetic data only in tests, never commit GRID data or anything derived from it, never claim a test or result
that did not happen.

Commit rules for every commit:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .idea/ files other than .idea/runConfigurations/, *.zst, *.jsonl,
  store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. Typing a burned champion's full name chooses another champion (web/src/ui/suggest.ts).
   planSuggestions puts every burned champion after the free ones, as the Air 6 prompt asked. So when the
   typed text is the full name of a burned champion, a free champion whose name merely starts with it comes
   first: after game 1 of that replay, "Vi" lists Viego, Anivia and Sivir before Vi, and "Vi" then Enter puts
   Viego in the plan. The user typed Vi and gets Viego, with nothing to say so.
   - When the query is a champion's full name (compared by championKey, so case, spaces and punctuation do
     not matter), that champion comes first, with its note if it is burned. The rest keep today's order:
     free matches, then burned ones with their reason. Champions in `exclude` stay out, as today.
   - Tests in web/src/ui/suggest.test.ts: a burned champion typed in full comes first with its note while a
     free champion starting with the same letters follows ("vi" with Vi burned and Viego free); a free
     champion typed in full stays first; a full name typed in another case or without its apostrophe
     ("kaisa" for Kai'Sa); a query that is not a full name keeps today's order (the existing "ka" test).
   - Draft entry does not use planSuggestions and does not change.

2. The replay-window button loses keyboard focus (web/src/ui/ScoutingPanel.tsx).
   Above the scouting counts of a replayed series, "Count every game in the data" and "Count only games
   before it" are two different buttons in two branches of the JSX. Pressing one by keyboard replaces it with
   the other, so focus falls back to the top of the page and a keyboard user has to tab through the whole
   board again.
   - Keep focus on the control after it is pressed: for example render one button whose label and action
     change with the window, so it is the same element before and after. The line of text beside it keeps
     today's wording.
   - Keep the rest of the panel as it is, including the per-team windows and the date inputs.

After the last commit, open the app in a browser with the real store (python -m burnlist serve), replay T1 vs
KT Rolster from LCK Cup 2025 as T1, show the real game 1, and check by keyboard: "Vi" then Enter in game 3's
top pick chooses Vi and the column shows why it is burned; "Vie" then Enter still chooses Viego; pressing
Enter on "Count every game in the data" leaves focus on the same control, now "Count only games before it",
and pressing Enter again goes back to 5 games of KT Rolster. If you cannot open a browser, say so instead of
claiming it. Leave the browser's saved plan as you found it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 8: keep keyboard focus inside the pop-ups, and give it back when they close (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 7 commits (96462e7 and fac453d) were reviewed outside the IDE
and passed: pytest 49, vitest 165, the build and python -m burnlist check. In the browser, on the real store
at 1366x768, replaying T1 vs KT Rolster (LCK Cup 2025) as T1: "Vi" then Enter in game 3's top pick chose Vi
with "Vi was picked by KT Rolster in game 1", "Vie" then Enter chose Viego, and Enter on the replay-window
button kept focus on it both ways (109 games, then 5). The browser's saved plan was left as it was.

A keyboard walk of the two pop-up windows then found two problems. Both pop-ups are a div with
role="dialog" and aria-modal="true": the draft entry (web/src/ui/DraftEntry.tsx, opened by "Enter game N
draft" in web/src/ui/PlanBoard.tsx) and the replay picker (web/src/ui/ReplayPicker.tsx, opened by "Replay a
real series"); App.tsx renders both. Fix them in this order, one commit each. Work test-first where the change
has logic: write the test that reproduces it, run it and watch it fail, then make it pass. The rules in
AGENTS.md apply: synthetic data only in tests, never commit GRID data or anything derived from it, never claim
a test or result that did not happen.

Commit rules for every commit:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. Tab leaves an open pop-up (DraftEntry.tsx and ReplayPicker.tsx).
   With the game 1 draft open, about 30 presses of Tab move focus out of the pop-up to "Notes for game 1"
   on the board behind it, which the pop-up covers. The pop-up says it is modal, so focus should stay in it.
   - While a pop-up is open, Tab from its last focusable control goes to its first, and Shift+Tab from its
     first goes to its last. Controls behind it are never reached.
   - Put the wrap-around rule in one small pure function both pop-ups use (for example: given the number of
     focusable controls, the index of the focused one, and whether Shift is held, return the index to focus,
     or null to let the browser move focus as usual), and test it in vitest. The tests run in the node
     environment, with no DOM, so test the function, not the components.
   - Keep what the draft entry already does with keys: typing, Enter, Backspace on an empty box, the arrow
     keys in the suggestions, Escape, and the discard question with its own focus rule (focusTarget in
     web/src/ui/draftFlow.ts).

2. Closing a pop-up drops focus to the top of the page (App.tsx, and the two pop-ups if needed).
   Open the game 1 draft with Enter on "Enter game 1 draft", then press Escape: focus lands on the page body,
   and a keyboard user has to tab through the whole board again. The replay picker does the same: Enter on
   "Replay a real series", then Escape.
   - When a pop-up closes by Escape or Cancel, focus goes back to the button that opened it.
   - When the draft entry closes by saving, focus goes back to that game's "Enter game N draft" button if it is
     still on the page; if not, to that game's column (its heading may need tabIndex={-1}).
   - When a series is chosen in the replay picker, focus goes to the "Replay a real series" button, which stays
     in the header.
   - Keep the rest as it is. The "New series" form is not a pop-up and does not change.

After the last commit, open the app in a browser with the real store (python -m burnlist serve) at 1366x768
and check by keyboard only: in a series, Enter on "Enter game 1 draft", Tab 40 times and Shift+Tab 40 times,
and focus stays in the pop-up; Escape puts focus back on "Enter game 1 draft". Then Enter on "Replay a real
series", Tab past the last series and back, Escape, and focus is back on that button. Then replay T1 vs KT
Rolster (LCK Cup 2025) as T1 and say where focus is after the replay starts. If you cannot open a browser, say
so instead of claiming it. Before you start, copy the browser's saved plan (localStorage key
burnlist.series.v1) and put it back afterwards, exactly as you found it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 9: team names that are not in the data, in the series form and the scouting panel (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 8 commits (f2589c3 and 8c0cd0b) were reviewed outside the IDE
and passed: pytest 49, vitest 175, the build and python -m burnlist check. In the browser, on the real store
at 1366x768 and by keyboard only: Tab and Shift+Tab stayed inside the draft entry and the replay picker,
Escape gave focus back to the button that opened each one, choosing a series left focus on "Replay a real
series", and saving game 3's draft put focus on the "Game 3" heading with a visible outline. The browser's
saved plan was put back as it was.

The review then recounted the scouting numbers of FlyQuest from the store with a separate Python script, and
they matched the app (bans when drafting first and second, first picks, a player's pool). It also found one
problem, in the "New series" form, that hits the people this is for first. Team names in the GRID data are
sponsor names: Cloud9 is "Cloud9 Kia", Team Liquid is "Team Liquid Alienware", Gen.G is "Gen.G Esports".
Typing "Cloud9" and "Team Liquid" and pressing "Start series" starts a series with no scouting at all, and the
scouting panel then says "Team Liquid has no games in the GRID data, so there is nothing to scout", although the
data has 112 games of Team Liquid Alienware. The form says nothing before the series starts.

Fix it in this order, one commit each. Work test-first where the change has logic: write the test that
reproduces it, run it and watch it fail, then make it pass. The rules in AGENTS.md apply: synthetic data only
in tests (made-up team names and ids, as in the existing tests), never commit GRID data or anything derived
from it, never claim a test or result that did not happen.

Commit rules for every commit:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. Say under each team name whether it is in the data, and offer the close names (web/src/ui/SeriesSetup.tsx).
   Today resolveTeam matches a typed name only when it equals a data team name, ignoring case.
   - Add a pure function that takes the store's teams (id to name) and the typed text and returns either the
     exact match (by today's rule) or the data teams whose names contain the typed text, compared by lowercase
     letters and digits only (so "geng" finds "Gen.G Esports" and "team liquid" finds "Team Liquid
     Alienware"). Names that start with the typed text come first, then alphabetical; at most three; nothing for
     fewer than two letters or digits. An exact match wins even when longer names also contain it ("Karmine
     Corp" is a team, and so is "Karmine Corp Blue").
   - Tests in vitest with made-up teams: an exact match in another case; a short form that finds a longer name;
     punctuation ignored; an exact match that wins over a longer name containing it; the order and the limit of
     three; one letter finds nothing; text that matches nothing.
   - In the form, when the store is loaded and a field is not empty, show one short line under that field,
     linked to it with aria-describedby:
     - exact match: that the team is in the GRID data, with its number of games in the store;
     - close names: that the typed name is not a team name in the GRID data, and one button per close name,
       labelled with the full name, that puts it in the field;
     - nothing close: that the name is not in the GRID data, so this team will have no scouting.
     A typed name that is not in the data still starts a series, as today. Keep the sentence under the fields.
   - Use the function in resolveTeam too, so the exact-match rule lives in one place.

2. Say what is true when a team is not in the data (web/src/ui/ScoutingPanel.tsx).
   When the team of the plan has no id in the store, the panel says "<name> has no games in the GRID data".
   That is wrong for "Team Liquid", whose games are in the data under another name. Say instead that <name> is
   not a team name in the GRID data, so there is nothing to scout, and that the board still works. If the
   function from step 1 finds close names for it, list them after the sentence as plain text (for example
   "Teams in the data with a similar name: Team Liquid Alienware."), with no button: changing a team in a series
   that has started is out of scope. A plan that has a team with an id keeps today's panel.

After the last commit, open the app in a browser with the real store (python -m burnlist serve) at 1366x768.
Before you start, copy the browser's saved plan (localStorage key burnlist.series.v1) and put it back
afterwards, exactly as you found it. In "New series", by keyboard: type "Cloud9" and say what the line under the
field reads; press the "Cloud9 Kia" button and say what the line reads then, with the number of games; type
"Team Liquid" as the opponent and choose "Team Liquid Alienware" the same way; start the series and say how many
games of Team Liquid Alienware the scouting panel counts. Then start a series with "Team Liquid" typed and not
replaced, and say what the scouting panel says. If you cannot open a browser, say so instead of claiming it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 10: a replaced plan can be brought back (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 9 commits (e836548 and c6c7f91) were reviewed outside the IDE
and passed: pytest 49, vitest 185, the build and python -m burnlist check. In the browser, on the real store
at 1366x768 and by keyboard: "Cloud9" offered "Cloud9 Kia", and choosing it read "with 142 games in the store",
the same count as a separate Python script; "Team Liquid" offered "Team Liquid Alienware" and the started series
counted 112 games; a series started with "Team Liquid" left as typed showed the new sentence and the similar
name. The browser's saved plan was put back as it was.

The review then tested export and import in the browser. Export wrote the saved plan exactly, and importing that
file gave it back exactly. It also found one problem that can lose a coach's work. The browser keeps one plan.
Three actions replace it at once, without a question and without a way back:
- "Start series" in "New series" (App.tsx, the onStart of SeriesSetup);
- choosing a series in "Replay a real series" (startReplay in App.tsx);
- "Import plan" with a valid file (upload in App.tsx).
With a plan of two entered games in the browser, choosing T1 vs KT Rolster in the replay picker replaced it
straight away: no question, no notice, no undo, and browser storage held only the new plan.

Fix it in this order, one commit each. Work test-first where the change has logic: write the test that
reproduces it, run it and watch it fail, then make it pass. The rules in AGENTS.md apply: synthetic data only
in tests, never commit GRID data or anything derived from it, never claim a test or result that did not happen.

Commit rules for every commit:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. Know when a plan holds work, and keep the one it was replaced by (web/src/plan/).
   - A pure function that says whether a plan holds work of its own: any ban, main pick, backup, expected
     opponent pick or note in any game, or any played game entered by hand (source "manual"). Games replayed from
     GRID data are not work of its own: they can be replayed again. A plan just made by newSeries holds none.
   - Keep the replaced plan in browser storage under its own key, next to burnlist.series.v1, one plan only: a
     later replacement overwrites it. Saving, loading and clearing it go through functions in
     web/src/plan/storage.ts that take the storage as a parameter, like saveLocal and loadLocal, and loading
     checks it with isSeriesPlan; a damaged or missing value gives no previous plan, not an error.
   - Tests in vitest: the work function for a new plan, for each kind of work, and for a plan with only replayed
     games; saving and loading the previous plan with a fake storage, a damaged value, and the key being separate
     from burnlist.series.v1.

2. Say what was replaced, and give it back (App.tsx).
   - When one of the three actions replaces a plan that holds work, keep the old plan as the previous plan and
     say so in the notice that is already there (role="status"), for example "The plan for Alpha Test vs Bravo
     Test was replaced." with a button "Bring it back". After an import, the notice keeps "Imported <file>." and
     adds this sentence.
   - "Bring it back" swaps them: the previous plan becomes the plan, and the plan it replaced becomes the previous
     plan, so pressing it twice returns to where you were. The notice then says which plan is back.
   - When the replaced plan holds no work, nothing changes from today and no previous plan is kept.
   - Do not add a question before the actions: they stay one step, and the way back is the button.
   - Keep the rest as it is: Export, the draft entry, the replay picker, and the notice's Dismiss button.

After the last commit, open the app in a browser with the real store (python -m burnlist serve) at 1366x768.
Before you start, copy the browser's saved plan (burnlist.series.v1) and put it back afterwards, exactly as you
found it; also remove the previous-plan key you added if it was not there before. With a plan that holds work,
choose T1 vs KT Rolster (LCK Cup 2025) as T1 in the replay picker: say what the notice reads, press "Bring it
back" by keyboard, say which plan is shown and what the notice reads, and press it again. Then do the same with
"New series" and with "Import plan" (you may set the file input's files from a script in the page, since the
file dialog cannot be driven). Then reload the page after a replacement and say whether "Bring it back" is still
offered; decide what is right and tell me what you decided. If you cannot open a browser, say so instead of
claiming it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 11: forgetting a replaced plan (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 10 commits (b86a091 and 1a50fe2) were reviewed outside the IDE
and passed: pytest 49, vitest 192, the build and python -m burnlist check. In the browser, on the real store
at 1366x768: replaying T1 vs KT Rolster over the saved test plan showed "The plan for Alpha Test vs Bravo Test
was replaced." with "Bring it back"; Enter on it brought the plan back byte for byte and kept focus on the
button; Enter again brought T1 vs KT Rolster back with "Show the real game 1" still offered; an import showed
"Imported <file>." and the same sentence. The browser's saved plan was put back and the previous-plan key
removed.

The review confirmed the cost you wrote down for the reload: after Enter on "Dismiss" and a reload, "The plan
for Alpha Test vs Bravo Test, replaced earlier, is kept." comes back, on every reload, until another replacement.
clearPrevious is not called anywhere in the app. The owner has decided: dismissing that notice lets the kept plan
go. One change, one commit. Work test-first where the change has logic: write the test that reproduces it, run
it and watch it fail, then make it pass. The rules in AGENTS.md apply: synthetic data only in tests, never commit
GRID data or anything derived from it, never claim a test or result that did not happen.

Commit rules:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- The commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

Dismissing a notice that offers "Bring it back" lets the kept plan go (web/src/App.tsx).
- When the notice offers "Bring it back", its other button is labelled "Forget it" instead of "Dismiss", so it is
  plain that pressing it gives up the way back. Pressing it hides the notice, calls clearPrevious, and forgets the
  kept plan in the app's state too, so a reload shows no notice and "Bring it back" is not offered again.
- A notice that does not offer "Bring it back" (export, an import error, an import that replaced nothing) keeps
  its "Dismiss" button and changes nothing in storage, as today.
- Nothing else is lost by it: the current plan stays as it is.
- Keyboard: after either button hides the notice, focus must not fall to the page body. Send it to a sensible
  place (for example the header's first button, or the board) and say where you chose.
- If the choice between "Forget it" and "Dismiss", or what pressing it does, has logic worth a test, put it in a
  pure function and test it in vitest; if you find none, say why in your summary.
- Update the README tour if it mentions this notice.

After the commit, open the app in a browser with the real store (python -m burnlist serve) at 1366x768. Before
you start, copy the browser's saved plan (burnlist.series.v1) and put it back afterwards, exactly as you found
it, and leave no burnlist.series.previous.v1 key behind. By keyboard: replay T1 vs KT Rolster (LCK Cup 2025) as
T1 over the saved plan; say what the notice's two buttons read; reload and say what the notice reads; press
"Forget it" and say where focus goes; reload and say whether a notice is shown and whether
burnlist.series.previous.v1 is still in browser storage. Then export the plan and say what the notice's button
reads. If you cannot open a browser, say so instead of claiming it.

Then give me a short summary: the commit, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 12: undo for Clear game, and the final-game reset box (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 11 commit (329207e) was reviewed outside the IDE and passed:
pytest 49, vitest 194, the build and python -m burnlist check. In the browser, on the real store at 1366x768,
by keyboard: the replaced-plan notice showed "Bring it back" and "Forget it"; "Forget it" put focus on "Replay a
real series" and removed burnlist.series.previous.v1; after a reload no notice came back; the export notice kept
a single "Dismiss".

A walk of the plan board and the series form found two problems. Fix them in two commits, one per problem. Work
test-first: write the test that reproduces each problem, run it and watch it fail, then make it pass. The rules
in AGENTS.md apply: synthetic data only in tests, never commit GRID data or anything derived from it, never claim
a test or result that did not happen.

Commit rules:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- Each commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. "Clear game" deletes an entered draft at once, with no way back (web/src/ui/PlanBoard.tsx, web/src/App.tsx).
   Found: on the saved test plan, Enter on "Clear game" under game 2 (a draft of 20 actions entered by hand)
   removed the game from the plan and from browser storage. No notice was shown, nothing could undo it, and focus
   fell to the page body because the button was gone.
   - After "Clear game", the notice says which game was cleared (for example "Game 2's draft was cleared.") and
     offers "Undo", which puts that exact played game back. Keep the cleared game in the app's state only; it
     does not need to survive a reload.
   - Focus goes to that game's heading (it already has tabIndex -1 and data-game-heading), both after "Clear
     game" and after "Undo"; never to the page body.
   - The notice shows one message at a time. Decide what happens when this notice replaces a notice that offered
     "Bring it back", and what "Undo" does if the user has entered a new draft for that game in the meantime;
     say what you chose and why. The kept previous plan in browser storage must not be lost by this.
   - Put the logic that can be tested (what the notice says, putting the game back) in pure functions and test
     them in vitest.

2. The "Clear the burned list for the last possible game" box stays ticked when it is disabled, and the burned
   strip then says something false (web/src/ui/SeriesSetup.tsx, web/src/ui/BurnStrip.tsx).
   Found: in "New series", ticking the box with Bo3 and hard Fearless, then choosing "Standard draft", leaves the
   box ticked but disabled; the plan is saved with resetOnFinalGame true, and the strip reads "Standard draft:
   nothing is burned. The list is cleared for game 3." Ticking it and then choosing Bo1 gives "Picked champions
   are burned for both teams. The list is cleared for game 1." The draft rules themselves are right: the engine
   only clears the list when the format is above 1 and Fearless is on.
   - The form shows the box unticked while it is disabled, and a new plan is saved with resetOnFinalGame false
     whenever the box is disabled. Choosing Bo3 or Bo5 with Fearless on again may show the user's earlier choice;
     say what you chose.
   - The strip's sentence comes from one pure function that uses the same condition as the engine, so a plan
     imported or stored with the odd combination still reads true. Test it in vitest for Bo1, Bo3 and Bo5 with
     hard, soft and off.

After the commits, open the app in a browser with the real store (python -m burnlist serve) at 1366x768. Before
you start, copy the browser's saved plan (burnlist.series.v1) and put it back afterwards, exactly as you found
it, and leave no burnlist.series.previous.v1 key behind. Your browser's saved plan may hold no game entered by
hand; if so, enter a game draft by keyboard first. Then by keyboard: press "Clear game" on an entered game and say
what the notice reads and where focus goes; press "Undo" and say whether the game is back as it was and where
focus goes. Then in "New series" repeat both cases from problem 2 and say what the box and the strip read. If you
cannot open a browser, say so instead of claiming it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 13: scouting window across opponents, and the search boxes for screen readers (written 2026-12-14)

```
Read AGENTS.md and README.md first. Your Air 12 commits (b79564e, 644ff32) were reviewed outside the IDE and
passed: pytest 49, vitest 204, the build and python -m burnlist check. In the browser, on the real store at
1366x768, by keyboard: "Clear game" on game 2 showed "Game 2's draft was cleared." with Undo and Dismiss, and focus
went to the "Game 2" heading; Undo showed "Game 2's draft is back.", the saved plan was byte for byte as before,
and focus stayed on the heading. In "New series" the reset box was unticked and disabled for Standard draft and
for Bo1, the plan was saved with false, and the strip no longer said the list is cleared.

A walk of the scouting panel and the champion search boxes found two problems. Fix them in two commits, one per
problem. Work test-first: write the test that reproduces each problem, run it and watch it fail, then make it
pass. The rules in AGENTS.md apply: synthetic data only in tests, never commit GRID data or anything derived from
it, never claim a test or result that did not happen.

Commit rules:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- Each commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. The scouting window of one opponent is kept for another opponent, and then scouting shows nothing with no
   reason given (web/src/App.tsx, web/src/ui/ScoutingPanel.tsx).
   Found: with T1 vs G2 Esports on the board, ticking the event "LEC - Winter 2025" in the scouting window gave
   "20 games of G2 Esports in the window". Then "Import plan" with a plan file for T1 vs Gen.G Esports: the
   window still held the LEC event, which Gen.G never played. The summary read "0 games of Gen.G Esports in the
   window", every list said there were no games, each player read "0 of 0 champions still free" and "No games in
   the window", and none of Gen.G's event boxes was ticked, so nothing on screen said why. The cause is in App.tsx:
   ScoutingPanel is keyed "plan" for every plan that is not a replay, so its window state survives a plan change
   that does not pass through the "New series" form. "Bring it back" swaps the plan the same way.
   - When the plan's teams change (import, "Bring it back", or any other way), each side's scouting window starts
     fresh, as it does after "New series". A replayed series keeps its own starting window (the day before it).
   - A window that still holds an event or patch the team never played must not hide it: either drop such values
     or show them as ticked boxes the user can untick. Say what you chose and why.
   - Put the logic that can be tested (the key or reset rule, and the handling of foreign events and patches) in
     pure functions and test them in vitest.

2. The champion search boxes do not tell a screen reader which suggestion is chosen (web/src/ui/ChampionPicker.tsx,
   web/src/ui/DraftEntry.tsx).
   Found: in a ban box on the board ("Add game 1 ban"), typing "ah" and pressing ArrowDown marks "Malzahar" with
   aria-selected="true", but the input has no aria-activedescendant and the options have no id, so a screen reader
   says nothing as the arrow keys move; it has no aria-autocomplete either. In the draft entry pop-up the search
   input ("draft-search") is not a combobox at all: it has no role, no aria-controls and no aria-expanded, and its
   listbox ("Matching champions") is not tied to it.
   - Both inputs follow the ARIA combobox pattern with a listbox popup: role="combobox", aria-autocomplete="list",
     aria-controls naming the listbox, aria-expanded true only while suggestions show, each option with a unique id,
     and aria-activedescendant pointing at the marked option while the list shows (none when it is empty).
   - Keep the keys as they are (Enter, ArrowUp, ArrowDown, Escape in the board picker; Backspace on an empty box in
     the draft pop-up) and keep mouse picking working.
   - Put the shared attribute logic in one pure function used by both and test it in vitest, including the empty
     list and the marked option at the first and last place.

After the commits, open the app in a browser with the real store (python -m burnlist serve) at 1366x768. Before
you start, copy the browser's saved plan (burnlist.series.v1) and put it back afterwards, exactly as you found
it, and leave no burnlist.series.previous.v1 key behind. Then: start T1 vs G2 Esports, tick an LEC event in the
scouting window, import a plan file for T1 vs Gen.G Esports, and say what the window summary and the event boxes
read. Then by keyboard, in a ban box on the board and in the draft entry pop-up, type a few letters, press
ArrowDown twice, and say what aria-activedescendant names and whether that element is the marked option. If you
cannot open a browser, say so instead of claiming it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 14: the replay list limit, and our roster in a replay (written 2026-12-15)

```
Read AGENTS.md and README.md first. Your Air 13 commits (6281bb7, eb40137) were reviewed outside the IDE and
passed: pytest 49, vitest 217, the build and python -m burnlist check. In the browser, on the real store at
1366x768: after ticking an LEC event for G2 Esports and importing a plan against Gen.G Esports, the window read
"115 games of Gen.G Esports in the window" with no box ticked; in a board ban box and in the draft pop-up,
aria-activedescendant named the marked option, Escape removed it, and the keys and mouse picking worked as before.

A walk of the replay pop-up and of the scouting panel during a replay found two problems. Fix them in two commits,
one per problem. Work test-first: write the test that reproduces each problem, run it and watch it fail, then make
it pass. The rules in AGENTS.md apply: synthetic data only in tests, never commit GRID data or anything derived
from it, never claim a test or result that did not happen.

Commit rules:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- Each commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. "Replay a real series" cuts its list at 40 series and does not say so (web/src/ui/ReplayPicker.tsx).
   Found: the pop-up opens with the filter "Cloud9". 45 series with two or more games match it, but the list shows
   40, newest first, ending at 2025-05-04; the five older ones cannot be reached with that filter, and nothing on
   screen says the list was cut. With the filter emptied, 552 series match and 40 show, again with no word.
   - When more series match than are shown, the pop-up says how many match and how many are shown, and how to
     narrow the list (team or event). When all are shown, it says nothing extra. Choose whether to also offer a
     way to show more; say what you chose and why.
   - Keep the order (newest first), the filter by team or event, Escape and the focus trap as they are.
   - Put the filtering, ordering and counting in a pure function and test it in vitest, including a match count
     above, at and below the limit, and an empty filter.

2. During a replay, our own side's player pools use the team's latest roster in the store, not the roster that
   played the series (web/src/ui/ScoutingPanel.tsx, web/src/ui/series.ts).
   Found: replaying the LTA North series of 2025-05-04 as Cloud9 Kia, the store has the same five Cloud9 Kia
   players in all three games, with Zven in the second slot. On the Cloud9 Kia side of the scouting panel the
   second pool is Tactical, Cloud9 Kia's player in its latest game in the store, who reads "0 of 0 champions still
   free" and "No games in the window" (the window ends the day before the series); Zven is not shown. The
   opponent's side is right, because seriesFromStore sets opponentLineup from the series' first game.
   - In a replay, our side's pools use the roster our team fielded in the replayed series (the same game the
     opponent's lineup comes from), so both sides show the players who played it. Outside a replay our side keeps
     the team's latest roster.
   - If a replay's games hold no roster for our team, fall back as the opponent's side does; say what you did.
   - Put the choice of our side's lineup in a pure function and test it in vitest with synthetic stores: a replay
     where the latest roster differs from the series roster, a non-replay plan, and a series with no roster.

After the commits, open the app in a browser with the real store (python -m burnlist serve) at 1366x768. Before
you start, copy the browser's saved plan (burnlist.series.v1) and put it back afterwards, exactly as you found
it, and leave no burnlist.series.previous.v1 key behind. Then: open "Replay a real series" and say what the
pop-up reads with the filter "Cloud9" and with the filter emptied. Then replay the 2025-05-04 series as Cloud9
Kia, switch the scouting panel to Cloud9 Kia, and say which five players it lists. If you cannot open a browser,
say so instead of claiming it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 15: the plan of a played game, and reversed window dates (written 2026-12-15)

```
Read AGENTS.md and README.md first. Your Air 14 commits (1524075, b9129fd) were reviewed outside the IDE and
passed: pytest 49, vitest 228, the build and python -m burnlist check. In the browser, on the real store at
1366x768: "Replay a real series" read "45 series match; the newest 40 are shown. ..." with "Show all 45", which
showed 45 rows and put focus on row 41; an empty filter read "552 series match; ..." with 40 rows; replaying the
2025-05-04 series as Cloud9 Kia listed Vulcan, Zven, Blaber, Thanatos, Loki on our side, Zven with 10 champions.

A walk of the plan board and the scouting window found two problems. Fix them in two commits, one per problem.
Work test-first: write the test that reproduces each problem, run it and watch it fail, then make it pass. The
rules in AGENTS.md apply: synthetic data only in tests, never commit GRID data or anything derived from it, never
claim a test or result that did not happen.

Commit rules:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- Each commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. Once a game's draft is entered, the coach's plan for that game disappears from the board
   (web/src/ui/PlanBoard.tsx).
   Found: on the saved test plan (games 1 and 2 entered), typing "If they first-pick Azir, answer with Taliyah."
   in "Notes for game 3" saved it in browser storage. After entering and saving a full game 3 draft by keyboard,
   the game 3 column showed only the played draft with "Edit draft" and "Clear game": no notes, and no planned
   bans, picks, backups or expected opponent picks, although the note was still stored in games[2].notes. Nothing
   on the page lets the coach read the plan again or compare it with what was played, short of "Clear game".
   - Under a played game, the board shows the coach's plan for that game (bans, picks with backups, expected
     opponent picks, notes) for reading, without the plan inputs, and only the parts that hold something. When the
     plan is empty, nothing extra shows. Choose whether the notes stay editable after the game is played; say what
     you chose and why.
   - Do not change what "Clear game", "Undo", export or import do with the plan.
   - Put what to show in a pure function and test it in vitest: an empty plan, a plan with only notes, and a full
     plan.

2. The scouting window takes a "From" date after its "To" date and then shows nothing, with no reason given
   (web/src/ui/ScoutingPanel.tsx).
   Found: with T1 vs G2 Esports, setting From to 2026-06-01 and To to 2025-06-01 (set from a script: typing into
   the date boxes in the Claude Code browser pane did not change them) gave "0 games of G2 Esports in the window",
   "No games drafting first in the window." in every list, and "0 of 0 champions still free" with "No games in the
   window." for each player. Both inputs reported themselves valid, and the window's only note still read "No box
   ticked means every event or patch; empty dates mean no limit. Both ends are included."
   - When From is after To, the window says so next to the dates, in words, tied to the date inputs for screen
     readers, and the inputs are marked invalid. Choose whether to keep the counts at zero or to ignore the dates
     until they are fixed; say what you chose and why. Equal dates are a valid one-day window.
   - Put the check in a pure function and test it in vitest: From before, equal to and after To, and either one
     empty.

After the commits, open the app in a browser with the real store (python -m burnlist serve) at 1366x768. Before
you start, copy the browser's saved plan (burnlist.series.v1) and put it back afterwards, exactly as you found
it, and leave no burnlist.series.previous.v1 key behind. Then: write a note and a planned ban for an unplayed game,
enter and save that game's draft by keyboard, and say what the game's column shows. Then start T1 vs G2 Esports,
set From after To in the scouting window, and say what the window reads; then set the dates equal and say the
count. If you cannot open a browser, say so instead of claiming it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 16: standard-draft wording, and the Bo5 board at laptop width (written 2026-12-15)

```
Read AGENTS.md and README.md first. Your Air 15 commits (21fd5ad, 3d01de1) were reviewed outside the IDE and
passed: pytest 49, vitest 234, the build and python -m burnlist check. In the browser, on the real store at
1366x768: after a full game 3 draft was saved, the column showed "Our plan" with Bans Azir, Mid Taliyah and the
note, and "Clear game" gave the plan inputs back; From 2026-06-01 and To 2025-06-01 read "0 games of G2 Esports in
the window: From is after To" with the line next to the dates, and equal dates 2026-06-07 gave 5 games.

A walk of a standard-draft series and of a Bo5 series found two problems. Fix them in two commits, one per
problem. Work test-first: write the test that reproduces each problem, run it and watch it fail, then make it
pass. The rules in AGENTS.md apply: synthetic data only in tests, never commit GRID data or anything derived from
it, never claim a test or result that did not happen.

Commit rules:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- Each commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not push.

1. A standard-draft series still talks about burned champions (web/src/ui/BurnStrip.tsx,
   web/src/ui/DraftEntry.tsx, web/src/ui/ScoutingPanel.tsx).
   Found: a new series "Alpha Std vs Bravo Std", Bo3, "Standard draft". The strip's first line reads "Standard
   draft: nothing is burned.", but the strip is labelled "Burned champions" for screen readers and each team's row
   read "nothing burned yet". After game 1 was entered, the strip listed each team's game 1 picks inside <s>
   elements (the class "off" removes the line, so it is not struck on screen, but the markup still says
   "struck"). In the game 1 draft pop-up, a search with no match read "No free champion matches "...". It may be
   burned or already in this draft." The scouting panel's player-pool note always says "Struck through: burned for
   <team> in this series." Under standard draft nothing can be burned, so those words are wrong there.
   - Under standard draft, the strip, its label, the empty rows, the no-match line in the draft pop-up and the
     pool note say what is true: champions picked so far, with no "burned" and no struck-through markup. Under
     hard and soft Fearless, keep every word and the struck markup as they are now.
   - Put the wording that depends on the rule in pure functions and test them in vitest for "off", "soft" and
     "hard".

2. In a Bo5 series, games 4 and 5 are off screen at a usual laptop width, with nothing showing they exist
   (web/src/styles.css, web/src/ui/PlanBoard.tsx).
   Found: T1 vs G2 Esports, Bo5, hard Fearless, at 1366x768. The board (section.board, "Series plan") is 939 px
   wide next to the 352 px scouting panel; its five columns are 272 px each, so it scrolls sideways (scrollWidth
   1408). Games 1 to 3 show, game 4 is cut at the panel's edge, and game 5 is fully hidden. The board's own
   sideways scrollbar sits at its bottom, at y=887 in a 768 px window, so it is not on screen when the page opens.
   Bo5 is the format where Fearless matters most.
   - At 1280x800 and 1366x768, a Bo5 board lets the coach see that there are five games and reach each one
     without finding a hidden scrollbar. Choose how (for example wrapping the columns into rows, narrower columns,
     or a row of game links at the top of the board); say what you chose and why. Bo1 and Bo3 at the same widths,
     and the layout under 760 px, must look as they do now.
   - If the change is only CSS, there may be nothing for vitest to test. In that case say so plainly, and check it
     in the browser instead, by measuring: every game column's heading is inside the window width.

After the commits, open the app in a browser with the real store (python -m burnlist serve). Before you start,
copy the browser's saved plan (burnlist.series.v1) and put it back afterwards, exactly as you found it, and leave
no burnlist.series.previous.v1 key behind. Then: at 1366x768, start a standard-draft Bo3, enter and save game 1 by
keyboard, and say what the strip and the draft pop-up's no-match line read; start a hard-Fearless Bo5 between two
teams from the data and say where each game column's heading is, at 1366x768 and at 1280x800; and look at a Bo3
at 1366x768 and say whether it changed. If you cannot open a browser, say so instead of claiming it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 17: imported plans whose games do not fit, and a way to games 4 and 5 of a Bo5 (written 2026-12-15)

```
Read AGENTS.md and README.md first. Your Air 16 commits (184b872, a10c988) were reviewed outside the IDE and
passed: pytest 49, vitest 237, the build and python -m burnlist check. In the browser, on the real store: under a
standard draft the strip read "Champions picked so far" and "nothing picked yet", picks were plain spans, the
pop-up read "No champion matches "zzq". It may already be in this draft.", and the pool note had no "Struck
through" sentence; hard and soft Fearless read as before. A T1 vs G2 Esports Bo5 board had the class "board wrap"
and no sideways scroll at 1366x768 and 1280x800, Bo3 was unchanged, and 375 px was one column. As your summary
said, games 4 and 5 start at y=889, below the fold on first load.

A walk of "Import plan" and of the Bo5 board found two problems. Fix them in two commits, one per problem. Work
test-first: write the test that reproduces each problem, run it and watch it fail, then make it pass. The rules in
AGENTS.md apply: synthetic data only in tests, never commit GRID data or anything derived from it, never claim a
test or result that did not happen.

Commit rules:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- Each commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not use git stash. Do not push.

1. "Import plan" accepts a plan whose games do not fit together (web/src/plan/storage.ts, isSeriesPlan).
   Found: starting from the saved test plan (Alpha Test vs Bravo Test, Bo3, soft Fearless, games 1 and 2 played),
   three edited copies were imported through the file input (files set from a script, as the browser pane cannot
   use a file dialog). Each was taken without a word, with "Imported <file>. The plan for Alpha Test vs Bravo Test
   was replaced.":
   - played held game 2 twice, with different picks: the board showed one game 2, while the strip listed game 2
     picks from both copies under one "Game 2" (Jinx, Rell, Syndra and Kalista twice for Alpha Test);
   - played game 2 named "Charlie Test" as first and blue team: the board showed "Charlie Test blue, first", and
     the strip dropped that game's picks for Alpha Test, so under soft Fearless they were no longer burned for it;
   - every entry of games had gameNumber 1: the board showed three columns all headed "Game 1".
   - The check rejects a plan where two played games share a number, where a played game's teams are not the
     plan's two teams (first and second are the two teams, each once, as teamKey gives them for us and them, and
     blue is one of them), or where games[i].gameNumber is not i + 1. Look at how a replayed game stores its
     teams before you write the team check, so plans saved from a replay still load and still export.
   - isSeriesPlan also guards the plan saved in browser storage, so a damaged saved plan now gets "The saved
     series could not be read, so a new one was started." That is intended; say so in the commit body.
   - Test each of the three cases in vitest, plus a valid plan, a plan with a replayed game, and an export of it.

2. In a Bo5, nothing on the first screen shows that games 4 and 5 exist (web/src/ui/PlanBoard.tsx,
   web/src/styles.css).
   Found: T1 vs G2 Esports, Bo5, hard Fearless. At 1366x768 and 1280x800 the wrapped board shows games 1 to 3 at
   y=208; the headings of games 4 and 5 are at y=889, below the window. Only the title ("Bo5") says there are
   more games, and a keyboard user reaches them only by tabbing through every input of games 1 to 3.
   - On first load at those sizes, the board shows that games 4 and 5 are there and lets the coach go straight to
     any game, with the mouse and with the keyboard; focus lands in that game's column. Choose how (for example a
     short row of game links at the top of the board); say what you chose and why. Bo1 and Bo3 need no change;
     if what you add shows there too, say so.
   - Put any logic (which games to list, what each says, for example whether it is entered) in a pure function and
     test it in vitest. If the rest is markup and CSS only, say so plainly and check it in the browser.

After the commits, open the app in a browser with the real store (python -m burnlist serve) at 1366x768. Before
you start, copy the browser's saved plan (burnlist.series.v1) and put it back afterwards, exactly as you found it,
and leave no burnlist.series.previous.v1 key behind. Then: import the three damaged copies above and say what the
page says for each; import an undamaged export and say that it loads; replay a real series from "Replay a real
series", reload the page, and say whether it still loads; start a hard-Fearless Bo5 between two teams from the
data and go to game 5 with the keyboard only, saying where focus lands. If you cannot open a browser, say so
instead of claiming it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```

## Air 18: undo for every cleared game, and window choices that hold no game (written 2026-12-15)

```
Read AGENTS.md and README.md first. Your Air 17 commits (a5fc84a, b4c1147) were reviewed outside the IDE and
passed: pytest 49, vitest 246, the build and python -m burnlist check. In the browser, on the real store at
1366x768: the three damaged copies gave "That file is not a usable Burnlist plan: game 2 is entered twice.",
"... game 2 is not between Alpha Test and Bravo Test." and "... the plan for game 2 is numbered 1.", each leaving
the saved plan as it was; an undamaged copy imported; a replayed Cloud9 Kia vs LYON Bo5 with two real games
loaded again after a reload; and from the top of that page 11 Tab presses and Enter put focus on the "Game 5"
heading. The saved Bo3 shows no row of game buttons.

A walk of "Clear game" and of the scouting window found two problems. Fix them in two commits, one per problem.
Work test-first: write the test that reproduces each problem, run it and watch it fail, then make it pass. The
rules in AGENTS.md apply: synthetic data only in tests, never commit GRID data or anything derived from it, never
claim a test or result that did not happen.

Commit rules:
- Run python -m pytest, cd web && npm test, cd web && npm run build, and python -m burnlist check first.
  All must pass.
- Stage only the files you changed, by name. Never git add -A. Never stage .cache/, .venv/, web/dist/,
  node_modules/, .superpowers/, .playwright-mcp/, .idea/ files other than .idea/runConfigurations/, *.zst,
  *.jsonl, store.json.
- Each commit message gets a one-line subject, a short body, and the line
  "Made with Claude Agent in JetBrains Air (PyCharm)." before any trailers.
- Do not use git stash. Do not push.

1. Clearing a second game throws away the first one's Undo, without a word (web/src/App.tsx, the cleared state).
   Found: on the saved test plan (games 1 and 2 entered), "Clear game" under game 2 showed "Game 2's draft was
   cleared. Undo Dismiss". "Clear game" under game 1 then showed "Game 1's draft was cleared. Undo Dismiss", and
   Undo brought back game 1 only ("Game 1's draft is back."). Game 2's draft, its ten picks and its ban entered by
   hand, was gone, with no way back and nothing that said so. App.tsx keeps one cleared game
   (useState<PlayedGame | null>).
   - Every cleared game stays recoverable until something ends the chance to undo: the notice names each cleared
     game and offers to bring each back (or all of them; choose and say why). Restoring one leaves the others
     recoverable. What ends the chance today still ends it: replacing the plan (new series, replay, import),
     "Bring it back", export and Dismiss end it for all of them; entering a new draft for a cleared game ends it
     for that game, with the line clearedNotice gives now.
   - Put the list logic (add a cleared game, restore one, what the notice says) in pure functions and test them in
     vitest: one clear, two clears then restoring each in either order, and a clear of the same game twice.

2. Ticking an event and a patch that share no game empties the window with no reason given
   (web/src/ui/ScoutingPanel.tsx, web/src/ui/scoutWindow.ts).
   Found: T1 vs G2 Esports. The window offered 5 events and 19 patches for G2 Esports. Ticking "LEC - Winter 2025"
   gave "20 games of G2 Esports in the window"; also ticking patch "16.10" gave "0 games of G2 Esports in the
   window" and "No games drafting first in the window.", while the only note still read "No box ticked means every
   event or patch; empty dates mean no limit. Both ends are included." Nothing says that ticked events and ticked
   patches must both match, or which choices still hold games.
   - Each event and patch box shows how many of the team's games it would add to the window as it stands, so a
     coach sees before ticking that "16.10" holds 0 of the LEC Winter 2025 games; and when the window is empty
     because the ticked events, patches and dates share no game, a line says so in words. Keep the reversed-dates
     line from Air 15 as it is.
   - Put the counting in a pure function and test it in vitest with synthetic games: no box ticked, one event,
     one event and one patch that share games, and one that share none.

After the commits, open the app in a browser with the real store (python -m burnlist serve) at 1366x768. Before
you start, copy the browser's saved plan (burnlist.series.v1) and put it back afterwards, exactly as you found it,
and leave no burnlist.series.previous.v1 key behind. Then: on the saved plan clear game 2, then game 1, and say
what the notice offers; bring back game 2 first, then game 1, and say whether both drafts are as they were. Then
start T1 vs G2 Esports, tick "LEC - Winter 2025", and say what the "16.10" box and the window read before and after
ticking it. If you cannot open a browser, say so instead of claiming it.

Then give me a short summary: the commits, the tests you added, what you checked in the browser and how, and
anything you decided that this prompt did not tell you.
```
