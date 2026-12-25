# JetBrains usage

**Status (2026-12-15): eighteen Air sessions so far.** Commits `b8fe017`, `62dbf9a`, `637908a` and `8801f81` (prompt
"Air 1"), `6ed04ce` (prompt "Air 2"), `a28a40c`, `6547d5c`, `50ef04e`, `66614cd`, `a532627` (prompt "Air 3"),
`9e8519c`, `1a574a9`, `6d75d07`, `380aed5` (prompt "Air 4"), `1a5e7bc`, `d1a8644` (prompt "Air 5"), `1dee75a`, `c12c289` (prompt "Air 6") and `96462e7`, `fac453d` (prompt
"Air 7") `f2589c3`, `8c0cd0b` (prompt "Air 8") `e836548`, `c6c7f91` (prompt "Air 9") `b86a091`, `1a50fe2` (prompt "Air 10") `329207e` (prompt "Air 11"), `b79564e`, `644ff32` (prompt "Air 12"), `6281bb7`, `eb40137` (prompt "Air 13"), `1524075`, `b9129fd` (prompt "Air 14"), `21fd5ad`, `3d01de1` (prompt "Air 15"), `184b872`, `a10c988` (prompt "Air 16"), `a5fc84a`, `b4c1147` (prompt "Air 17") and `8be7530`, `2ed83a4`, `4a8da13` (prompt "Air 18") were made by the Claude Agent in JetBrains Air. Everything up to commit `3e66665`, and the prompts, were written by
Claude Code in the Claude desktop app. The shared run configurations in
`.idea/runConfigurations/` (`Burnlist: build`, `serve`, `tests`, `check`) and `AGENTS.md` were written outside
the IDE, to prepare the project for PyCharm and JetBrains Air. So was `hosting/` (2026-12-25, Claude Code), which
publishes the built app unchanged. This file records what actually happened, with
evidence, and never claims usage that did not happen.

## Log

### 2026-12-14

- The first prompt for the Claude Agent in JetBrains Air was written by Claude Code and saved word for word in
  [air/PROMPTS.md](air/PROMPTS.md) ("Air 1"). It covers the minor issues left open by the v1 final review:
  draft-entry keys, malformed feeds, rolled-back games and skip counts.

### 2026-12-14: first Air session (prompt "Air 1")

- **What happened:** the owner pasted "Air 1" into the Claude Agent in JetBrains Air and reported that it had
  finished. The agent made four commits on `main` between 10:46 and 10:55 (UTC+7). Each commit message ends with
  "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `b8fe017`: draft entry. Enter saves a full draft, Escape asks before discarding, Backspace steps back over a
    "no ban" slot, and Save needs all ten picks. The decisions live in `web/src/ui/draftFlow.ts`, with tests.
  - `62dbf9a`: the build skips a malformed feed line (and counts it), an unreadable feed, or a game with an
    incomplete draft action, instead of stopping.
  - `637908a`: a game rolled back in a later valid session is dropped.
  - `8801f81`: every skip is one game, counted once. The agent rebuilt the store from the GRID data and updated
    the README numbers: 1684 games kept, 57 skipped (44 in invalid sessions, 8 with 19 draft actions, 5 with 18).
- **Where it ran:** the owner sent a screenshot of the session. The Air agent ran in the PyCharm window of the
  owner's other hackathon project, Sightline (`cloud9-hackathon`), not in a window opened on this repository.
  It ran inside an existing Air chat whose title begins "Issue 41: game-clustered inte" (the screenshot cuts the
  title off). Air's footer read "Sautéed for 3m 50s · done 10:55 AM". The commits still landed in this
  repository's `main`.
- **The agent's own summary** listed the choices it made unasked (among them a Cancel button, what counts as a
  changed draft, how skipped lines are counted, and how a corrupt zstd frame is handled). It ended with a
  "Not checked" note: it had not tried the draft overlay in a browser.
- **Not recorded here:** the model the agent used. The screenshot is not committed, because the window also
  shows Sightline's files.
- **Review outside the IDE**, by Claude Code in the Claude desktop app:
  - It read each diff.
  - It ran the checks: pytest 44 passed (28 before), vitest 85 passed (69 before), `npm run build` passed,
    `python -m burnlist check` passed.
  - It read the store the agent built (built 2026-12-14 03:54:57 UTC, with the new `linesSkipped` fields). Its
    summary matches the README. No game is listed twice, and 1684 + 57 = 1741, the game count in the data's
    metadata.
  - In the browser it checked that Backspace steps back over a "no ban" slot, that Escape asks when the draft
    changed, that Save is blocked with "10 picks still empty", and that Enter saves a full draft.
  - It found one gap: after "Keep editing" (by Escape or by click), keyboard focus falls to the page, so typing
    and Escape do nothing until the user clicks back into the overlay.

### 2026-12-14: prompt "Air 2" written

- Claude Code wrote the second prompt, for the focus gap found in the review above, and saved it word for word
  in [air/PROMPTS.md](air/PROMPTS.md) ("Air 2").

### 2026-12-14: second Air session (prompt "Air 2")

- **Where it ran:** the owner opened `E:\1Hackathon2026\burnlist` in PyCharm, with the `Burnlist: build` run
  configuration and the `main` branch shown, and pasted "Air 2" into the Claude Agent in Air.
- **Commit made by the agent in Air:** `6ed04ce` at 11:16 (UTC+7), "Return keyboard focus after the discard
  question closes". It adds a pure `focusTarget` in `web/src/ui/draftFlow.ts` with four tests and one focus
  effect in `DraftEntry.tsx`. The message ends with "Made with Claude Agent in JetBrains Air (PyCharm).".
- **Screenshot** of the agent's summary in the Air tab of PyCharm, taken by the owner:
  [jetbrains/2026-12-14-air-2-summary.png](jetbrains/2026-12-14-air-2-summary.png). It shows the checks the agent
  ran (pytest 44, npm test 89, build, check), that the four new tests failed before the change, and the choices it
  made unasked. It also shows that the owner's Claude Code hooks failed in Air's shell with
  "python3: command not found", so those hooks did not run during this session.
- **Review outside the IDE**, by Claude Code in the Claude desktop app:
  - It read the diff.
  - It ran the checks: pytest 44 passed, vitest 89 passed, `npm run build` passed, `python -m burnlist check`
    passed.
  - In the browser, focus returned to the search box after the question closed, both by Escape and by clicking
    "Keep editing". Typing went straight back into the box, and Discard still closed the overlay. No new console
    errors.

### 2026-12-14: hooks fixed for Air's shell

- The hooks that failed during the second session come from the hookify plugin, which runs `python3`. Python on
  this Windows machine provides `python.exe` and the `py` launcher but no `python3`. Claude Code added a small
  `python3` script to a folder on the owner's Windows PATH (outside this repository) that runs `py -3`. All four
  hookify hooks then ran without error in a bash shell set up like Air's. Whether they run in Air is checked in
  the next session.

### 2026-12-14: prompt "Air 3" written

- Claude Code wrote the third prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 3"). It
  covers five deferred minors from the v1 review:
  - the store check reads only the top level, and a damaged store is reported as missing;
  - HEAD requests bypass the server's routing;
  - the export link is revoked right after the click;
  - the run configurations name a Windows-only interpreter path;
  - a README example names a real team.

### 2026-12-14: third Air session (prompt "Air 3")

- **Where it ran:** in the PyCharm window opened on `E:\1Hackathon2026\burnlist`, on `main`, with the
  `Burnlist: build` run configuration selected. It ran in the existing Air chat of the second session (tab title
  begins "DraftEntry focus loss after d"), not in a new session. Air's footer read "Cooked for 14m 34s · done
  11:43 AM", and auto mode was on.
- **Screenshot** of the agent's summary, taken by the owner:
  [jetbrains/2026-12-14-air-3-summary.png](jetbrains/2026-12-14-air-3-summary.png). The summary says:
  - The test store in `fixture.ts` passed the new check unchanged. The real store passed too (1684 games, 745
    series), checked with a temporary test file that was then deleted.
  - Choices it made unasked: the store check also covers `build.slotStability`, which the scouting panel reads;
    any non-OK answer from the server counts as "missing", not only 404; a body that is not JSON counts as
    "damaged". Its first traversal test expected 404, but the server answers with the app shell, so the test now
    checks that HEAD matches GET and never returns the file. Accented letters in team names still become "-" in
    the export filename. "for example Cloud9" stays in the README tour, because it suggests what to type.
  - It did not open the damaged-store notice in a browser.
  - Run configurations: it did not find a way to start PyCharm run configurations from Air, so it ran the same
    commands from the shell with the `.venv` interpreter instead: `serve` started on 127.0.0.1:8770, `build` ran
    for 15 seconds and was stopped without changing the store, and `check` and the tests passed in the commit
    checks.
  - Twice a shell command waited for input and hung; it stopped both and deleted the two empty files they made,
    outside the repository.
  - It noted that commit `6f25182` came between its previous commit and this session's, and that it did not make
    it (Claude Code did).
- **Commits made by the agent in Air**, between 11:35 and 11:42 (UTC+7), one per issue. Each message ends with
  "Made with Claude Agent in JetBrains Air (PyCharm)." and a `Co-Authored-By: Claude Opus 5.5` trailer:
  - `a28a40c`: `checkStore` checks every store field the app reads and names the first problem by its path, for
    example `games[0].id is not a string`. `loadStore` now tells a store, a missing store and a damaged store
    apart, and the app shows a "could not be read" notice for a damaged one. 12 tests, including the 404 case.
  - `6547d5c`: HEAD requests go through the same routing as GET (one `_route` method) and send headers only.
    5 tests.
  - `50ef04e`: exporting a plan adds the link to the page for the click, removes it, and revokes the file URL 10
    seconds later instead of at once. The steps live in `web/src/plan/download.ts`, with 4 tests.
  - `66614cd`: the four run configurations use the `burnlist` module's interpreter instead of the Windows-only
    path `.venv/Scripts/python.exe`. The README's "In PyCharm" section says how to set the interpreter.
  - `a532627`: the README example "Azir was picked by LYON in game 1" now says "the opponent".
- **Review outside the IDE**, by Claude Code in the Claude desktop app:
  - It read each diff against the prompt.
  - It ran the checks: pytest 49 passed (44 before), vitest 105 passed (89 before), `npm run build` passed,
    `python -m burnlist check` passed.
  - It ran the new store check on the real store in `.cache/store.json` with a temporary test file, then
    deleted it: the store passed, with 1684 games.
  - Against the running server, HEAD answered 200 with the store's length for `/data/store.json`, and 200 with
    the app shell for `/series/plan`. A traversal path got the app shell, as it does for GET, so no file
    outside the app folder was reached.
  - In the browser, with a small synthetic damaged store in place of the real one (the real one was put back
    afterwards), the app showed "The GRID store could not be read (games[0].id is not a string)".
  - Pressing "Export plan" with the browser's file URL functions wrapped: the link was in the page when clicked,
    the URL was revoked about 10 seconds later, and no link was left behind.
  - The agent ran the run configurations' commands from the shell, not the configurations themselves. They now
    depend on the module name `burnlist`, which PyCharm takes from `pyproject.toml` and keeps in the untracked
    `.idea/burnlist.iml`.

### 2026-12-14: the four run configurations started from PyCharm

- At the owner's request, Claude Code (in the Claude desktop app, using computer use on the owner's PyCharm window
  for `E:\1Hackathon2026\burnlist`) picked each shared run configuration from the toolbar list and pressed Run.
  Each one started `E:\1Hackathon2026\burnlist\.venv\Scripts\python.exe -m burnlist ...`, so the project
  interpreter replaced the old hard-coded path:
  - `Burnlist: check` printed "check: no data files tracked" and finished with exit code 0.
  - `Burnlist: tests` printed "49 passed" and finished with exit code 0.
  - `Burnlist: serve` printed "Burnlist on http://127.0.0.1:8770". A request for `/data/store.json` from outside
    PyCharm got 200 and the whole store. It was then stopped with PyCharm's Stop button (exit code 0).
    Screenshot: [jetbrains/2026-12-14-run-configurations-serve.jpg](jetbrains/2026-12-14-run-configurations-serve.jpg).
  - `Burnlist: build` reached "30/745 series read" and was stopped with the Stop button, which ends it with a
    KeyboardInterrupt. The store in `.cache/` was not rewritten (its time stayed 10:54:57).
- These ran on Windows only. Whether the configurations start on macOS or Linux has not been tried.

### 2026-12-14: prompt "Air 4" written

- Claude Code wrote the fourth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 4"). It
  covers the last open minors from the v1 review:
  - win rates and Fearless depth in the player pools are only in tooltips;
  - pool rows do not say which team the games were for;
  - the opposing lineup can only be swapped for that team's own players, not any player or a typed name;
  - a played game is checked only against earlier games, so entering or editing games out of order can leave
    an impossible series unflagged.
- It asks the agent to check each change in a browser by keyboard after the last commit, or to say it could not.

### 2026-12-14: fourth Air session (prompt "Air 4")

- The owner ran the prompt in JetBrains Air. Four commits, 12:17 to 12:22, each with the line "Made with Claude
  Agent in JetBrains Air (PyCharm).":
  - `9e8519c`: each player's pool gets a "Win rates and game numbers" `<details>` element, built by `poolDetail`
    and `gameBreakdown` in `web/src/ui/format.ts`. The tooltip that held this is gone.
  - `1a574a9`: `playerPool` returns games per team. A row with games for another team says which teams, with
    games for each (`teamNote`), and a line above the pools explains it.
  - `6d75d07`: a lineup slot is a text box with suggestions for every player in the store, labelled by the team
    of the player's latest game (`web/src/data/players.ts`, `resolvePlayer`). An unknown name shows "No games in
    the data for <name>."
  - `380aed5`: `seriesProblems` in `engine.ts` checks every played game against the games before it. The board
    lists a played game's problems in its column, and the draft entry warns which later game saving would give a
    problem, without blocking the save (`laterGameWarnings`).
- Not recorded here: the agent's own summary and the Air window. The owner has not shared them yet, so whether the
  agent checked the changes in a browser is not known.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 136 passed in 11 files (105 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked".
- In the browser, with the real store on port 8770:
  - In a series entered by hand, game 1 was edited to pick a champion game 2 also picked. The draft entry showed
    "Game 2 would then have a problem: …". With that game 1 saved, game 2's column listed the problem and game 1
    showed none. The plan was put back afterwards.
  - Replaying a real LCK Cup 2025 series, the pool detail opened with Enter from the keyboard and read like
    "won 1 of 5 games (20%, 95% interval 4–62%), small sample; played in game 1 ×3, game 2 ×1, game 3 ×1".
  - One opposing player had games for two teams in the window, and the rows said which.
  - Typing "blaber" and Enter in a lineup slot chose the Cloud9 Kia player and showed that player's pool. A made-up name
    showed "No games in the data for <name>." and was kept in the saved plan as typed.
  - The console showed no new errors.
- On the real store, 282 players are suggested and no two share a display name, so the shared-name path is
  tested only with the fixture.
- Finding: one real series now shows a false problem. In series 2754353 game 2, GRID records Zyra as T1's ban and
  Jax as T1's pick in two actions that come in the reverse of the standard order (one of the two draft-order
  deviations in the build report; the rosters confirm Jax). The app places replayed actions by the standard order,
  so since v1 the board has shown Zyra as T1's pick 6 and Jax as a ban, burned Zyra and not Jax. With this change,
  game 3 also shows "Action 6: Zyra was picked by T1 in game 2", which the data contradicts. The other deviation
  game (series 2901037 game 3) has its first two bans in the reverse order. This bug was in the replay code before
  Air 4; the agent's change makes it visible.


### 2026-12-14: prompt "Air 5" written

- The owner chose to have Air fix the replay bug found in the Air 4 review. Claude Code wrote the fifth prompt and
  saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 5"). It covers:
  - `playedFromStore` places each replayed action in the standard slot that matches its team and type, instead of
    copying the GRID order, so the two out-of-order games burn and show the right champions;
  - `firstPicks` reads the first drafter's first pick by type instead of by index 6, and the agent looks for any
    other place that reads a draft action by its position;
  - after the commits, a temporary replay of every real series through `seriesProblems` (expected: 0 series with a
    problem) and a browser check of the T1 vs KT Rolster series.

### 2026-12-14: fifth Air session (prompt "Air 5")

- The first time the owner reported the session done, the repository had no new commits and no changed files, and
  the open PyCharm window was the Sightline project. The owner ran the prompt again in the Burnlist project.
- Two commits, 15:25 and 15:26, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `1a5e7bc`: `playedFromStore` places each replayed action in the standard slot for its team and type
    (`standardSlots` in `web/src/ui/series.ts`). A game whose actions do not fit the standard slots keeps the GRID
    sequence order. Seven new tests in `series.test.ts`, on fixture games with actions swapped at 11/12 and 0/1.
  - `d1a8644`: `firstPicks` takes the first action of type "pick" instead of `draft[6]`, with a test where the
    first pick sits at index 5.
- Not recorded here: the agent's own summary and the Air window, which the owner has not shared, so whether the
  agent ran the real-store replay and the browser check is not known.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 144 passed in 11 files (136 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked".
- A temporary test, deleted afterwards, replayed every series in the real store (745): `seriesProblems` reports no
  problem in any series (1 before). Exactly two games come out reordered, the two draft-order deviations in the
  build report. In all 1684 games, each team's picks read through the standard order equal its roster's champions.
  `firstPicks` gives the same counts as before for every team.
- In the browser, with the real store on port 8770, replaying T1 vs KT Rolster (LCK Cup 2025) as T1: game 2 shows
  Jax as T1's P6 and Zyra among T1's bans; after game 2 the picked list holds Jax and not Zyra; game 3 (where KT
  Rolster bans Zyra) shows no problem. The console showed no new errors. The saved plan in the browser was put
  back afterwards.

### 2026-12-14: prompt "Air 6" written

- Before writing it, Claude Code walked the README's 60-second tour in the browser on the real store (a 2026 LCS
  Bo5 replayed as Cloud9 Kia, at 1366x768). Replay, the burned strip, the "you planned Azir in games 3 and 4"
  conflict, keyboard draft entry and the discard question all worked. Two issues were found:
  - a burned champion typed into a planned main pick is ignored with no reason, and the typed text stays in the
    box although the plan holds nothing, while the same champion in a planned ban is accepted and flagged;
  - the scouting window of a replayed series is empty, so it counts the series itself and every later game
    (for T1 vs KT Rolster, 24 January 2025: 109 games of KT Rolster, 5 of them before that day).
- The prompt is saved word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 6").

### 2026-12-14: sixth Air session (prompt "Air 6")

- The owner ran the prompt in JetBrains Air, in the Burnlist project. Two commits, 15:45 and 15:51, each with the
  line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `1dee75a`: plan boxes list burned champions after the free ones, with "picked by <team> in game N"
    (`planSuggestions` in the new `web/src/ui/suggest.ts`). A chosen one is struck through and the column shows the
    conflict. Text not chosen is cleared when the box loses focus. Draft entry is unchanged.
  - `c12c289`: a replay records the series in the plan (`replayOf`, kept in browser storage, dropped by export and
    import), and the scouting window of both teams ends the day before the series (`windowBeforeSeries`), with a
    line that says so and a button that counts every game. The README tour mentions it.
- The end of the agent's summary, read by Claude Code from the Air window in PyCharm after the session
  ([screenshot](jetbrains/2026-12-14-air-6-summary-end.jpg); the start of the summary was scrolled out of view and
  is not recorded). The agent said, among other things:
  - plans saved before this change have no `replayOf` and keep the empty window, since saved plans are not
    migrated;
  - "Count every game" clears the end date for both teams, and replaying the same series again keeps the window
    the user set;
  - a date filter keeps games with no start time; the real store has none, so `filterGames` was left alone;
  - one slip: a shell command left an empty file, `E:\1Hackathon2026\burnlist-tmp-unused`, outside the repository,
    and the agent deleted it. Claude Code checked afterwards: the file is not there.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 158 passed in 12 files (144 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked".
- In the browser, with the real store on port 8770 at 1366x768, replaying T1 vs KT Rolster (LCK Cup 2025) as T1:
  - The panel said "Games before this series (24 Jan 2025), as a coach would have had them." and counted 5 games of
    KT Rolster, each list marked as a small sample. Pressing Enter on "Count every game in the data" counted 109,
    and the line offered "Count only games before it".
  - After game 1, typing "Vi" in game 3's top pick listed Viego, Anivia and Sivir, then Vi and Viktor with "picked
    by KT Rolster in game 1" and "picked by T1 in game 1". Choosing Viktor by arrow keys and Enter saved it, struck
    through, and the column showed "Viktor was picked by T1 in game 1".
  - "Az" typed in game 3's jungle pick and left with Tab was cleared; the plan held nothing.
  - The saved plan the browser held before was still there when the review started, and was put back afterwards.
    The console showed no new errors.
- Two small findings, not fixed:
  - Typing a burned champion's full name puts it after the free matches, so "Vi" then Enter chooses Viego. The prompt
    asked for that order; an exact name match first would avoid the surprise.
  - The replay-window button is replaced by the other one when pressed, so keyboard focus falls back to the top of
    the page.

### 2026-12-14: prompt "Air 7" written

- The owner chose to have Air fix the two small findings of the Air 6 review. Claude Code wrote the seventh prompt
  and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 7"). It covers:
  - a champion typed by its full name comes first in a plan box's suggestions, burned or not, so "Vi" then Enter
    chooses Vi and not Viego;
  - the replay-window button keeps keyboard focus when pressed, instead of being replaced by another button.

### 2026-12-14: seventh Air session (prompt "Air 7")

- The first time the owner reported the session done, the repository had no new commits and the Burnlist window
  still showed the Air 6 summary; the owner then ran the prompt in the Burnlist project.
- Two commits, 16:12 and 16:13, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `96462e7`: in `planSuggestions`, a champion whose full name is the query (by `championKey`) comes first,
    burned or not, before the list is cut to eight.
  - `fac453d`: the replay-window line has one button whose label and action change (`replayWindow` in
    `web/src/ui/format.ts`), so it keeps keyboard focus.
- The end of the agent's summary, shared by the owner as a screenshot
  ([air-7-summary](jetbrains/2026-12-14-air-7-summary.png)): the agent says it checked in Chromium through
  Playwright at 1366x768, by key presses, on `burnlist serve`: "Vi" chose Vi with the conflict shown, "Vie" chose
  Viego, and Enter on the window button kept focus both ways (109 games, then 5). It says it copied the browser's
  saved plan before and restored it after, with the same checksum, then deleted `.playwright-mcp/`. The start of the
  summary is not in the screenshot.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 165 passed in 12 files (158 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean and no `.playwright-mcp/`
  folder was left.
- In the browser, with the real store on port 8770 at 1366x768, replaying T1 vs KT Rolster (LCK Cup 2025) as T1:
  - Enter on "Count every game in the data" kept focus on the same element, now "Count only games before it", with
    109 games; Enter again kept focus and went back to 5 games.
  - After game 1, "Vi" in game 3's top pick listed Vi first with "picked by KT Rolster in game 1"; Enter chose Vi
    and the column showed "Vi was picked by KT Rolster in game 1". "Vie" then Enter in the jungle pick chose Viego.
  - The console showed no new errors. The browser's saved plan was put back afterwards.

### 2026-12-14: prompt "Air 8" written

- With no open findings left, Claude Code walked parts of the app the earlier reviews had not covered, in the
  browser with the real store on port 8770: a new Cloud9 Kia vs FlyQuest Bo3 with soft Fearless and the burned
  list cleared for game 3, the "you planned Azir in games 1 and 2" conflict, the page at 375 px wide (no sideways
  overflow), the labels of the scouting checkboxes and date inputs, and both pop-ups by keyboard.
- It found two keyboard problems in the pop-ups (the draft entry and the replay picker), both marked as modal:
  - with the game 1 draft open, 31 presses of Tab moved focus out of the pop-up to "Notes for game 1" behind it;
  - closing either pop-up with Escape left focus on the page body, not on the button that opened it.
- Claude Code wrote the eighth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 8").
  It asks Air to keep Tab and Shift+Tab inside an open pop-up through one tested pure function, and to give focus
  back to the opening button (or the game's column after a save) when a pop-up closes.
- The browser's saved plan was put back afterwards.

### 2026-12-14: eighth Air session (prompt "Air 8")

- Two commits, 16:32 and 16:34, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `f2589c3`: Tab and Shift+Tab wrap round inside the draft entry and the replay picker. The rule is a pure
    function, `wrapFocus` in `web/src/ui/popupFocus.ts`; `trapTab` applies it in each pop-up's key handler,
    before the draft entry's other keys.
  - `8c0cd0b`: when a pop-up closes, focus goes back to the button that opened it (Escape or Cancel), to the game's
    "Enter game N draft" button or, when that button is gone, the game's column heading (saving a draft), or to
    "Replay a real series" (choosing a series). The rule is a pure function, `returnFocus`.
- The end of the agent's summary, read by Claude Code from the Air window in PyCharm after the session
  ([screenshot](jetbrains/2026-12-14-air-8-summary-end.jpg); the start was scrolled out of view and is not
  recorded). The agent says that in the replay picker 84 presses of Tab through its 82 controls wrapped to the
  filter box, that after a replay starts focus is on "Replay a real series", that it copied the browser's saved
  plan and put it back with the same checksum, and that it deleted `.playwright-mcp/`. Among its own decisions:
  when the pop-up itself has focus, Tab goes to its first control and Shift+Tab to its last; "Discard" in the
  draft entry's discard question counts as Cancel.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 175 passed in 13 files (165 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean and no `.playwright-mcp/`
  folder was left.
- In the browser, with the real store on port 8770 at 1366x768, by keyboard:
  - in the saved test plan (games 1 and 2 entered), Enter on "Enter game 3 draft", 40 presses of Tab and 40 of
    Shift+Tab: focus stayed inside the pop-up; Escape put it back on "Enter game 3 draft";
  - Enter on "Replay a real series", 100 presses of Tab and 100 of Shift+Tab: focus stayed inside; Escape put it
    back on "Replay a real series";
  - choosing T1 vs KT Rolster (LCK Cup 2025) as T1 with Enter left focus on "Replay a real series";
  - in the test plan, 20 champions typed into game 3's draft and Enter saved it; the "Enter game 3 draft" button was
    gone, and focus was on the "Game 3" heading with a visible 2 px outline.
- The browser's saved plan was put back afterwards (games 1 and 2, as before).

### 2026-12-14: prompt "Air 9" written

- With no open findings, Claude Code checked the scouting numbers against the data. A Python script, written apart
  from the app's code, counted FlyQuest's games in `.cache/store.json`; a temporary vitest file, deleted after the
  run, printed what the app's own functions return on the same store. They matched: bans when drafting first
  (Yone 22/52, Gwen 11/52, Aurora, Varus and Vi 8/52, Jarvan IV 7/52), bans when drafting second (Varus 24/61,
  Yone 16/61, Pantheon and Vi 14/61, Orianna 11/61, Azir 8/61), first picks (Varus 6/52, Azir and Taliyah 4/52,
  Bard, Karma and Orianna 3/52), and the champion pool of the third player of FlyQuest's latest lineup (Karma 7
  games, 5 wins). In the store, every game's first pick was made by the team marked as drafting first.
- In the browser, on the real store at 1366x768, it found one problem in the "New series" form. Team names in the
  data carry sponsors ("Cloud9 Kia", "Team Liquid Alienware", "Gen.G Esports"). With "Cloud9" and "Team Liquid"
  typed, the form gave no sign, "Start series" started a series without scouting, and the scouting panel said
  "Team Liquid has no games in the GRID data", although the store has 112 games of Team Liquid Alienware.
- Claude Code wrote the ninth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 9").
  It asks for a tested pure function that finds the exact or close data team names for a typed name, a line under
  each name field with buttons for close names, and a true sentence in the scouting panel for a team that is not
  in the data.
- The browser's saved plan was put back afterwards.

### 2026-12-14: ninth Air session (prompt "Air 9")

- Two commits, 16:53 and 16:55, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `e836548`: `matchTeam` in the new file `web/src/data/teams.ts` finds the exact data team for a typed name, or
    up to three data names that contain it. Under each name field of "New series" a line says whether the name is
    a team in the data (with its games in the store), offers the close names as buttons, or says the team will have
    no scouting. `resolveTeam` uses `matchTeam`.
  - `c6c7f91`: for a team with no id in the store, the scouting panel says the name is not a team name in the GRID
    data and lists similar data names as plain text (`notInDataNote`).
- The end of the agent's summary, read by Claude Code from the Air window in PyCharm after the session
  ([screenshot](jetbrains/2026-12-14-air-9-summary-end.jpg); the start was scrolled out of view and is not
  recorded). Among the agent's own decisions: "letters and digits" includes non-Latin letters and digits; after a
  close name is chosen, focus goes back into the field, since the button disappears; and a plan team with no id
  whose name is a data team (a plan made or imported without the store) gets its own sentence, that the team is
  in the data but the series was started without its data. The agent says it copied the browser's saved plan and
  put it back with the same checksum, and deleted `.playwright-mcp/`.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 185 passed in 14 files (175 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean and no `.playwright-mcp/`
  folder was left.
- In the browser, with the real store on port 8770 at 1366x768, by keyboard in "New series":
  - "Cloud9" showed "“Cloud9” is not a team name in the GRID data. Teams with a similar name:" and a "Cloud9 Kia"
    button; Tab and Enter on it filled the field, put focus back in it, and the line read "Cloud9 Kia is in the
    GRID data, with 142 games in the store." (142 is also the count of Claude Code's own Python script);
  - "Team Liquid" offered "Team Liquid Alienware" the same way, the line then read 112 games, and the started
    series counted "112 games of Team Liquid Alienware in the window";
  - "Zzq Test" read "“Zzq Test” is not in the GRID data, so this team will have no scouting.";
  - a series started with "Team Liquid" left as typed showed "Team Liquid is not a team name in the GRID data, so
    there is nothing to scout. The board still works." and "Teams in the data with a similar name: Team Liquid
    Alienware.".
- The browser's saved plan was put back afterwards.

### 2026-12-14: prompt "Air 10" written

- With no open findings, Claude Code tested export and import in the browser, with the real store on port 8770.
  A script in the page caught the export link instead of letting it download: the file held the saved plan
  exactly. Importing that file through the file input, set from a script, gave the plan back exactly, with the
  notice "Imported burnlist-Alpha-Test-vs-Bravo-Test.json.".
- It found one problem that can lose work. With a plan of two entered games in the browser, choosing T1 vs KT
  Rolster in the replay picker replaced it at once: no question, no notice, no undo, and browser storage held only
  the new plan. "Start series" and "Import plan" replace the plan the same way (`App.tsx`).
- Claude Code wrote the tenth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 10").
  It asks for a tested function that says whether a plan holds work, the replaced plan kept under its own storage
  key, and a "Bring it back" button in the existing notice, with no question added before the three actions.
- The browser's saved plan was put back afterwards.

### 2026-12-14: tenth Air session (prompt "Air 10")

- Two commits, 17:13 and 17:15, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `b86a091`: `holdsWork` in `web/src/plan/model.ts` says whether a plan holds the user's own work (bans, picks,
    backups, expected picks, notes, games entered by hand; replayed games do not count). `savePrevious`,
    `loadPrevious` and `clearPrevious` in `web/src/plan/storage.ts` keep one replaced plan under the key
    `burnlist.series.previous.v1`.
  - `1a50fe2`: "Start series", choosing a replay and importing a file go through one `replacePlan` in `App.tsx`.
    When the replaced plan holds work, it is kept, and the notice says "The plan for <us> vs <them> was
    replaced." with "Bring it back", which swaps the two plans.
- The end of the agent's summary, read by Claude Code from the Air window in PyCharm after the session
  ([screenshot](jetbrains/2026-12-14-air-10-summary-end.jpg); the start was scrolled out of view and is not
  recorded). The agent says it checked the replay, "New series" and "Import plan" paths, and a reload. On the
  reload, which the prompt left to it, it decided that a kept plan is offered again after a reload, and wrote the
  cost: the notice comes back on every reload until the next replacement overwrites the kept plan, because
  Dismiss only hides it for that page view and the prompt asked to keep Dismiss as it was. It says it put the
  saved plan back with the same checksum, removed `burnlist.series.previous.v1`, and deleted `.playwright-mcp/`.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 192 passed in 14 files (185 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean, no `.playwright-mcp/`
  folder was left, and browser storage held only `burnlist.series.v1`.
- In the browser, with the real store on port 8770 at 1366x768:
  - with the saved test plan (two games entered by hand), choosing T1 vs KT Rolster (LCK Cup 2025) as T1 by
    keyboard showed "The plan for Alpha Test vs Bravo Test was replaced." with "Bring it back";
  - Enter on "Bring it back" showed "The plan for Alpha Test vs Bravo Test is back.", kept focus on the button, and
    the stored plan was byte for byte the one from before; Enter again brought T1 vs KT Rolster back, with "Show the
    real game 1" still offered;
  - importing a made-up "Charlie Test vs Delta Test" file, set on the file input from a script, showed "Imported
    charlie.json. The plan for Alpha Test vs Bravo Test was replaced." with "Bring it back".
- Confirmed the cost the agent wrote down: after Enter on "Dismiss" and a reload, the notice "The plan for Alpha
  Test vs Bravo Test, replaced earlier, is kept." came back, and it comes back on every reload. `clearPrevious` is
  not called anywhere in the app. Left open for the owner to decide.
- The browser's saved plan was put back afterwards and the previous-plan key removed.

### 2026-12-14: prompt "Air 11" written

- The owner decided the open point of the Air 10 review: dismissing the notice that offers "Bring it back" lets
  the kept plan go, so the notice does not come back on every reload. Claude Code wrote the eleventh prompt and
  saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 11"). It asks for the button to read "Forget
  it" on that notice, for it to call `clearPrevious`, for focus not to fall to the page body when a notice is
  hidden, and for other notices to keep "Dismiss" as they are.

### 2026-12-14: eleventh Air session (prompt "Air 11")

- The first time the owner reported the session done, the repository had no new commits, the Burnlist window
  was minimized and the Spotter window showed an earlier Spotter session; the owner then ran the prompt in the
  Burnlist project.
- One commit, 17:36, with the line "Made with Claude Agent in JetBrains Air (PyCharm).": `329207e`. When the notice
  offers "Bring it back", its other button reads "Forget it", which hides the notice and clears the kept plan from
  the app's state and from browser storage (`clearPrevious`). Other notices keep "Dismiss". Either button sends
  focus to the header's first button. The label rule is a pure function, `noticeCloseButton` in
  `web/src/ui/format.ts`.
- The end of the agent's summary, read by Claude Code from the Air window in PyCharm after the session
  ([screenshot](jetbrains/2026-12-14-air-11-summary-end.jpg); the start was scrolled out of view and is not
  recorded). The agent checked with Playwright in its own Chromium, whose saved plan held only replayed games, so it
  first started "Alpha Test vs Bravo Test" with a note in game 1 to have a plan with work. It says the exported file
  landed in the git-ignored `.playwright-mcp/` folder, which it deleted, and that the README tour does not mention
  this notice, so it left the README alone.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 194 passed in 14 files (192 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean and no `.playwright-mcp/`
  folder was left.
- In the browser, with the real store on port 8770 at 1366x768, over the saved test plan (two games entered by
  hand), by keyboard:
  - replaying T1 vs KT Rolster (LCK Cup 2025) as T1 showed "Bring it back" and "Forget it";
  - after a reload the notice read "The plan for Alpha Test vs Bravo Test, replaced earlier, is kept." with the same
    two buttons;
  - Enter on "Forget it" hid the notice, put focus on "Replay a real series", and left only
    `burnlist.series.v1` in browser storage; T1 vs KT Rolster stayed the plan;
  - after another reload no notice was shown;
  - Export (the download caught by a script in the page) showed "Plan exported." with a single "Dismiss", which put
    focus on "Replay a real series".
- The browser's saved plan was put back afterwards, with no previous-plan key left.

### 2026-12-14: prompt "Air 12" written

- Claude Code walked the plan board and the series form in the browser, with the real store on port 8770 at
  1366x768, and found two problems:
  - on the saved test plan, Enter on "Clear game" under game 2 (20 actions entered by hand) removed the game from
    the plan and from browser storage with no notice and no undo, and focus fell to the page body;
  - in "New series", ticking "Clear the burned list for the last possible game" and then choosing "Standard draft"
    left the box ticked but disabled, saved `resetOnFinalGame: true`, and the burned strip read "Standard draft:
    nothing is burned. The list is cleared for game 3."; ticking it and then choosing Bo1 gave "Picked champions
    are burned for both teams. The list is cleared for game 1." The engine itself only clears the list when the
    format is above 1 and Fearless is on.
- The browser's saved plan was put back afterwards, with no previous-plan key left.
- Claude Code wrote the twelfth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 12"):
  an "Undo" for "Clear game" with focus on the game's heading, and the reset box saved as false while disabled,
  with the strip's sentence from one pure function that uses the engine's condition.

### 2026-12-14: twelfth Air session (prompt "Air 12")

- Two commits, 18:37 and 18:38, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `b79564e`: after "Clear game" the notice says "Game <n>'s draft was cleared." with "Undo", which puts the
    exact played game back (kept in app state only); focus goes to the game's heading after both. Undo is
    withdrawn once a new draft is entered for that game, so it never overwrites one. The pure functions are
    `clearPlayed` and `restorePlayed` in `web/src/plan/model.ts` and `clearedNotice` and `restoredNotice` in
    `web/src/ui/format.ts`.
  - `644ff32`: the final-game box shows unticked while disabled and a new plan gets `resetOnFinalGame: false`; the
    user's choice shows again once Bo3 or Bo5 with Fearless is chosen. `clearsFinalGame` in
    `web/src/rules/engine.ts` is the one condition, now also requiring Fearless to be on, and the burned strip's
    sentence comes from `burnRuleNote` in `web/src/ui/format.ts`, which uses it.
- The agent's own summary was not read: the Burnlist window in PyCharm was minimized when Claude Code reviewed the
  session, so what the agent says it checked in the browser is not recorded here.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 204 passed in 14 files (194 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean and no `.playwright-mcp/`
  folder was left.
- In the browser, with the real store on port 8770 at 1366x768:
  - on the saved test plan, Enter on "Clear game" under game 2 showed "Game 2's draft was cleared." with "Undo" and
    "Dismiss", put focus on the "Game 2" heading, and took game 2 out of browser storage;
  - Enter on "Undo" showed "Game 2's draft is back.", put focus on the "Game 2" heading, and the stored plan was
    byte for byte the one from before;
  - in "New series", ticking the final-game box and then choosing "Standard draft" showed it unticked and disabled;
    choosing hard Fearless again showed it ticked; starting with "Standard draft" saved `resetOnFinalGame: false`
    and the strip read "Standard draft: nothing is burned.";
  - ticking it and then choosing Bo1 showed it unticked and disabled, saved `resetOnFinalGame: false`, and the strip
    read "Picked champions are burned for both teams.";
  - a stored Bo1 plan with `resetOnFinalGame: true`, set from a script as an older version would have saved it,
    read "Picked champions are burned for both teams." after a reload.
- The browser's saved plan was put back afterwards, with no previous-plan key left.

### 2026-12-14: prompt "Air 13" written

- Claude Code walked the scouting panel and the champion search boxes in the browser, with the real store on port
  8770 (the browser pane was 1024x768 this time), and found two problems:
  - with T1 vs G2 Esports on the board, ticking "LEC - Winter 2025" in the scouting window gave "20 games of G2
    Esports in the window"; importing a plan file for T1 vs Gen.G Esports then kept that event, so the summary
    read "0 games of Gen.G Esports in the window", every list and player pool was empty, and none of Gen.G's
    event boxes was ticked. In `App.tsx` the panel is keyed "plan" for every plan that is not a replay;
    "New series" was not affected, because the form replaces the board and the panel starts again;
  - in a board ban box, typing "ah" and pressing ArrowDown marked "Malzahar" with `aria-selected="true"`, but the
    input had no `aria-activedescendant` and the options no id; the draft pop-up's search input had no combobox
    role and was not tied to its listbox.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.
- Claude Code wrote the thirteenth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 13"):
  a fresh scouting window whenever the plan's teams change, and the ARIA combobox pattern for both search boxes
  from one tested pure function.

### 2026-12-14: thirteenth Air session (prompt "Air 13")

- Two commits, 23:53 and 23:54, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `6281bb7`: the scouting panel's key is `scoutingKey` in `web/src/ui/scoutWindow.ts` (the replayed series and
    both team keys), so each side's window starts fresh when either team changes, however the plan was replaced.
    A chosen event or patch the team never played is kept as a ticked box marked "(no games of <team>)"
    (`windowChoices`), so it can be unticked instead of silently emptying the panel.
  - `eb40137`: both champion search inputs take their attributes from `comboboxAria` in `web/src/ui/combobox.ts`
    (`role="combobox"`, `aria-autocomplete="list"`, `aria-controls`, `aria-expanded` only while suggestions show,
    `aria-activedescendant` naming the marked option); every option gets an id from `optionId`. The board's
    listbox is now always rendered and hidden while empty, and got an `aria-label`.
- The agent's own summary was read in the PyCharm window
  ([screenshot](jetbrains/2026-12-14-air-13-summary-end.jpg); the start was scrolled out of view and is not
  recorded here). It lists its decisions: the window key, showing rather than dropping foreign values, the
  always-rendered listbox, the extra `aria-label` and `autoComplete="off"`, and no README change. It says it did
  not test a mouse pick in the draft pop-up.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 217 passed in 16 files (204 in 14 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean and no `.playwright-mcp/`
  folder was left.
- In the browser, with the real store on port 8770 at 1366x768:
  - in the board's "Add game 3 ban" box, typing "ah" and pressing ArrowDown twice gave `role="combobox"`,
    `aria-autocomplete="list"`, `aria-expanded="true"` and `aria-activedescendant` naming the option "Nilah", the
    only option with `aria-selected="true"`; option ids on the page were unique. Escape emptied the box, set
    `aria-expanded="false"`, removed `aria-activedescendant` and hid the list; no empty list showed anywhere;
  - picking a suggestion with the mouse still added it as a ban;
  - in the game 3 draft pop-up, typing "an" and pressing ArrowDown twice gave the same attributes on
    `draft-search`, with `aria-controls` naming the "Matching champions" listbox and `aria-activedescendant`
    naming "Akshan", the marked option. Enter filled ban 1 with Akshan and moved on to ban 2 with the list closed;
    Backspace on the empty box went back to ban 1; Escape closed the pop-up and focus went back to
    "Enter game 3 draft";
  - with T1 vs G2 Esports, ticking "LEC - Winter 2025" gave "20 games of G2 Esports in the window"; importing a
    plan file for T1 vs Gen.G Esports then gave "115 games of Gen.G Esports in the window", no event or patch box
    ticked, and filled lists and player pools. The "(no games of ...)" box itself was not seen, because the new key
    no longer carries a window across teams; it is covered by the vitest tests only.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.

### 2026-12-15: prompt "Air 14" written

- Claude Code walked the replay pop-up and the scouting panel during a replay in the browser, with the real store
  on port 8770 at 1366x768, and found two problems:
  - "Replay a real series" opened with the filter "Cloud9"; 45 series with two or more games matched it, but the
    list showed 40, ending at 2025-05-04, with nothing saying it was cut (`slice(0, 40)` in `ReplayPicker.tsx`).
    With the filter emptied, 552 series match and at most 40 show;
  - replaying the 2025-05-04 LTA North series as Cloud9 Kia, the store has the same five Cloud9 Kia players in all
    three games, with Zven second; our side of the scouting panel listed Tactical there instead (the team's latest
    roster in the store), whose pool read "0 of 0 champions still free" and "No games in the window". The
    opponent's side used the series roster.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.
- Claude Code wrote the fourteenth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 14"):
  the pop-up says when the list is cut, and a replay's own side uses the roster that played the series.

### 2026-12-15: fourteenth Air session (prompt "Air 14")

- Two commits, 00:14 and 00:17, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `1524075`: the replay list comes from `replayRows` in `web/src/ui/replayList.ts` (filter, newest first, the
    number matched). When more match than the 40 shown, a line tied to the filter box by `aria-describedby` reads
    "<n> series match; the newest 40 are shown. Type a team or event to narrow the list." with a "Show all <n>"
    button that moves focus to the first series it reveals; typing a new filter brings the limit back.
  - `b9129fd`: `ourLineup` in `web/src/ui/series.ts` gives our side, in a replay, the roster our team fielded in the
    series' first game (the game the opponent's lineup comes from), and the latest roster otherwise. Both sides
    share `seriesLineup`, which falls back to the team's latest roster when that game has none; before, the
    opponent's side stored an empty lineup in that case and the panel then showed the latest roster.
- The agent's own summary was read in the PyCharm window
  ([screenshot](jetbrains/2026-12-15-air-14-summary-end.jpg); the start was scrolled out of view and is not
  recorded here). It explains the "Show all" button (a filter cannot always reach older series without knowing
  their event), says it left out a live `role="status"` so the count is not announced on every keystroke, and
  reports that a one-off node script it tried for an edit was blocked by a safety check and that it made the same
  edit with the Edit tool instead.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 228 passed in 17 files (217 in 16 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean and no `.playwright-mcp/`
  folder was left.
- In the browser, with the real store on port 8770 at 1366x768:
  - "Replay a real series" opened with focus on the filter "Cloud9", 40 rows ending at 2025-05-04, and the line
    "45 series match; the newest 40 are shown. Type a team or event to narrow the list." with "Show all 45";
  - Tab then Enter on "Show all 45" showed 45 rows, the last on 2025-01-26, removed the line, and put focus on
    "as Cloud9 Kia" in row 41 (2025-04-27);
  - emptying the filter by keyboard gave "552 series match; the newest 40 are shown. ..." with "Show all 552" and
    40 rows, so the limit came back;
  - replaying the 2025-05-04 series as Cloud9 Kia, the LYON side listed Hena, Saint, Oddielan, Lyonz, Licorice,
    and the Cloud9 Kia side listed Vulcan, Zven, Blaber, Thanatos, Loki, with Zven at "10 of 10 champions still
    free" instead of Tactical with no games.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.

### 2026-12-15: prompt "Air 15" written

- Claude Code walked the plan board and the scouting window in the browser, with the real store on port 8770 at
  1366x768. Before that, a script over the store found that none of its 552 series of two or more games repeats
  a pick within the series, so replaying them under hard Fearless flags nothing false. The walk found two problems:
  - on the saved test plan, a note typed in "Notes for game 3" was saved, but after a full game 3 draft was entered
    by keyboard and saved, the column showed only the played draft: the note and the rest of the game's plan were
    no longer shown anywhere, though `games[2].notes` still held the note;
  - with T1 vs G2 Esports, From 2026-06-01 and To 2025-06-01 (set from a script; typing into the date boxes in
    the browser pane did not change them) gave "0 games of G2 Esports in the window" and empty lists, with both
    inputs valid and no word that the dates were reversed.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.
- Claude Code wrote the fifteenth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 15"):
  show the plan under a played game, and say so when the window's From date is after its To date.

### 2026-12-15: fifteenth Air session (prompt "Air 15")

- Two commits, 00:29 and 00:30, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `21fd5ad`: under a played game the board shows "Our plan" for that game, read-only and only the parts that
    hold something (`planSummary` in `web/src/ui/planSummary.ts`); nothing shows for an empty plan. The notes are
    read-only there too. "Clear game", "Undo", export and import are unchanged. README mentions it under "Plan the
    series".
  - `3d01de1`: `dateRangeProblem` in `web/src/ui/format.ts` gives a sentence when From is after To; it shows next
    to the dates with `role="alert"`, both date inputs get `aria-invalid` and `aria-describedby` pointing at it,
    and the window's summary adds ": From is after To" so the reason shows while the window is closed. The counts
    stay at zero. Equal dates are a valid one-day window.
- The agent's own summary was not read: the Burnlist window in PyCharm was minimized when Claude Code reviewed the
  session, so what the agent says it checked in the browser and decided is not recorded here beyond its commit
  messages.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 234 passed in 18 files (228 in 17 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean and no `.playwright-mcp/`
  folder was left.
- In the browser, with the real store on port 8770 at 1366x768:
  - on the saved test plan, games 1 and 2 (no plan) showed no "Our plan" section;
  - by keyboard, game 3 got the planned ban Azir, the mid pick Taliyah and the note "If they first-pick Azir,
    answer with Taliyah."; a full game 3 draft was entered by keyboard and saved with the Save button pressed from
    a script. The column then showed the played draft and, under it, "Our plan" (labelled "Our plan for game 3")
    with Bans Azir, Mid Taliyah and the note, and no input;
  - Enter on "Clear game" under game 3 showed "Game 3's draft was cleared." and gave back the plan inputs holding
    Azir, Taliyah and the note;
  - with T1 vs G2 Esports, From 2026-06-01 and To 2025-06-01 (set from a script, as before) gave the summary
    "0 games of G2 Esports in the window: From is after To", also with the window closed, the line "From
    (1 Jun 2026) is after To (1 Jun 2025), so no game can be in the window. Change one of the dates.", and both
    inputs `aria-invalid="true"` and described by that line;
  - equal dates 2026-06-01 removed the line and the invalid marks (0 games that day); equal dates 2026-06-07, the
    last day G2 Esports played in the store, gave "5 games of G2 Esports in the window", the number of its games
    on that day; From 2026-01-01 to 2026-06-01 gave 51 games.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.

### 2026-12-15: prompt "Air 16" written

- Claude Code walked a standard-draft series, the board on a phone-width window and a Bo5 series in the browser,
  with the real store on port 8770. It found two problems:
  - in "Alpha Std vs Bravo Std" (Bo3, standard draft) the strip says "Standard draft: nothing is burned." but is
    labelled "Burned champions", its empty rows read "nothing burned yet", and after game 1 the picks sit in `<s>`
    elements (not struck on screen); the draft pop-up's no-match line says "It may be burned", and the scouting
    pool note always speaks of champions struck through as burned;
  - in T1 vs G2 Esports, Bo5, at 1366x768 the board is 939 px wide with five 272 px columns (scrollWidth 1408):
    game 4 is cut, game 5 is hidden, and the board's sideways scrollbar is at y=887, below the window.
- Also seen, not put in the prompt: at 375x812 the board, the strip and the draft pop-up fit the width with no
  sideways scrolling; the store's latest G2 Esports lineup (five games on 2026-06-07) includes a player named
  "LECTest1" in the data, which the app shows as it is.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.
- Claude Code wrote the sixteenth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md) ("Air 16"):
  say what is true under standard draft, and make a Bo5 board's five games visible at laptop width.

### 2026-12-15: sixteenth Air session (prompt "Air 16")

- Two commits, 01:17 and 01:20, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `184b872`: the wording that depends on the rule comes from three pure functions in `web/src/ui/format.ts`
    (`burnStripWords`, `noMatchLine`, `poolStruckNote`), tested for off, soft and hard. Under a standard draft the
    strip is labelled "Champions picked so far", empty rows read "nothing picked yet", picks are plain text, the
    draft pop-up's no-match line reads "No champion matches "...". It may already be in this draft.", and the pool
    note drops its "Struck through" sentence. Hard and soft Fearless read as before.
  - `a10c988`: a board with more than three games gets the class `wrap` and lays its columns out in rows
    (`repeat(auto-fit, minmax(17rem, 1fr))`), 3 + 2 at 1280 and 1366 px. CSS and a class name only; the commit
    says there is no vitest test for it and that it was measured in the browser instead.
- The end of the agent's summary, read in the PyCharm window
  ([screenshot](jetbrains/2026-12-15-air-16-summary-end.jpg)); the start was not visible, as PyCharm cannot be
  scrolled from the background. It says the agent:
  - chose wrapping into rows over narrower columns (under 190 px, too narrow for the pickers) or a row of game links
    (which would point at columns still off screen), and named the catch itself: at 768 or 800 px high, games 4
    and 5 are below the fold on first load, reached by scrolling down, with "Bo5" in the title;
  - compared the Bo3 board before and after by stashing the layout change, rebuilding and measuring, then putting
    it back: identical at 1366x768 and 1280x800; it says the stash is gone and the tree is clean;
  - kept the strip's first line, "Standard draft: nothing is burned.", as true, and left the README unchanged;
  - put its own browser's saved plan back (1803 characters; its browser is not the one Claude Code uses), removed
    the previous-plan key, stopped the server and deleted `.playwright-mcp/`.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 237 passed in 18 files (234 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean and no `.playwright-mcp/`
  folder was left.
- In the browser, with the real store on port 8770:
  - at 1366x768 the saved soft-Fearless test plan still has the strip labelled "Burned champions" with 11 struck
    picks, and its three game columns at 305 px, in one row, the board class unchanged ("board");
  - "Alpha Std vs Bravo Std" (Bo3, standard draft): the strip is labelled "Champions picked so far" and reads
    "nothing picked yet"; in the game 1 pop-up "zzq" gave "No champion matches "zzq". It may already be in this
    draft."; after all 20 actions were entered by keyboard and Enter saved, the strip listed each team's five picks
    in 10 plain `span` elements and no `<s>`;
  - T1 vs G2 Esports: under standard draft the pool note has no "Struck through" sentence; under hard Fearless it
    still reads "Struck through: burned for G2 Esports in this series.";
  - T1 vs G2 Esports, Bo5, hard Fearless: the board has the class "board wrap" and no sideways scroll (939 px wide,
    scrollWidth 939); game headings 1 to 3 sit at y=208 and games 4 and 5 at y=889, all inside the window width,
    at 1366x768 and at 1280x800. So the columns are all reachable by the page's own scroll, but on first load at
    those heights games 4 and 5 are below the fold, as the agent said;
  - at 375x812 the Bo5 board is a single 335 px column with no sideways scrolling.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.

### 2026-12-15: prompt "Air 17" written

- Claude Code walked "Import plan" in the browser, with the real store on port 8770 at 1366x768. Starting from the
  saved test plan, it imported three edited copies through the file input, with the file set from a script (the
  browser pane cannot use a file dialog). All three were accepted with "Imported <file>. The plan for Alpha Test
  vs Bravo Test was replaced.", and no console error:
  - two played entries for game 2 with different picks: the board showed one game 2, while the strip listed the
    picks of both under one "Game 2", Jinx, Rell, Syndra and Kalista twice for Alpha Test;
  - played game 2 with "Charlie Test" as first and blue team: the board showed "Charlie Test blue, first" and the
    strip dropped that game's picks for Alpha Test, so under soft Fearless they were no longer burned for it;
  - every game plan numbered 1: three columns all headed "Game 1".
- A script over the store found no series that repeats a game number (726 series), so rejecting repeated numbers
  cannot reject a replayed series; four series skip a number (for example games 1 and 3 of a Bo3).
- The second problem comes from the Air 16 review: in a Bo5 at 1366x768 and 1280x800 the headings of games 4 and 5
  are at y=889, below the window, and nothing but "Bo5" in the title says they are there.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.
- Claude Code wrote the seventeenth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md)
  ("Air 17"): reject imported plans whose games do not fit together, and give a Bo5 a visible way to each game.
  The prompt also asks the agent not to use `git stash`.

### 2026-12-15: seventeenth Air session (prompt "Air 17")

- When the owner first said the session was done, Claude Code found no new commit and the Burnlist window in
  PyCharm still showing the Air 16 summary; the prompt had not been run there yet. The owner ran it afterwards.
- Two commits, 01:59 and 02:01, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `a5fc84a`: `planProblem` in `web/src/plan/storage.ts` rejects a plan whose game plan i is not numbered i, whose
    played games repeat a number, or whose played game is not between the plan's two teams by `teamKey` (blue one
    of them); `isSeriesPlan` now requires it. An import names the problem ("That file is not a usable Burnlist
    plan: ..."); a file that is not a plan at all keeps "That file is not a Burnlist plan.". The commit body says
    a damaged saved plan now gets "The saved series could not be read, so a new one was started.", as intended.
  - `b4c1147`: a board of more than three games opens with a row of buttons labelled "Go to a game", one per game
    ("Game N, played" once entered or replayed), each putting focus on that game's column heading; `gameLinks` in
    `web/src/ui/gameLinks.ts` decides the list and is tested. Bo1 and Bo3 get no row.
- The end of the agent's summary, read in the PyCharm window
  ([screenshot](jetbrains/2026-12-15-air-17-summary-end.jpg)); the start was not visible. It says the agent reached
  game 5 by keyboard after a reload (11 Tab presses, then Enter, focus on the "Game 5" heading at y=375, the same at
  1280x800), put its browser's plan back, and chose buttons over links so the address does not change. It names a
  side effect it added: `scroll-margin-top` on every game heading, which also applies when "Clear game" or "Undo"
  focuses a heading in a Bo3. No `git stash` was used this time: the stash list was empty.

Review by Claude Code, outside the IDE:
- `python -m pytest`: 49 passed. `npm test`: 246 passed in 19 files (237 in 18 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". The working tree was clean and no `.playwright-mcp/`
  folder was left.
- In the browser, with the real store on port 8770 at 1366x768, files set on the file input from a script:
  - the copy with game 2 entered twice gave "That file is not a usable Burnlist plan: game 2 is entered twice.";
    the one naming "Charlie Test" gave "... game 2 is not between Alpha Test and Bravo Test."; the one with every
    game plan numbered 1 gave "... the plan for game 2 is numbered 1."; `{"hello":1}` gave "That file is not a
    Burnlist plan."; after each refusal the saved plan was unchanged;
  - an undamaged copy of the saved plan imported, with two played games;
  - "Replay a real series", the 2026-10-03 LCS series as Cloud9 Kia (Cloud9 Kia vs LYON, Bo5, hard Fearless), with
    "Show the real game 1" and "Show the real game 2": the row read "Game 1, played", "Game 2, played", "Game 3",
    "Game 4", "Game 5". After a reload the replayed plan loaded with its two games and the same row;
  - from the top of that page, 11 Tab presses reached "Game 5"; Enter put focus on the "Game 5" heading, with a
    visible 2 px outline, at y=375 after the page scrolled;
  - the saved Bo3 test plan shows no row.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.

### 2026-12-15: prompt "Air 18" written

- Claude Code walked "Clear game" and the scouting window in the browser, with the real store on port 8770 at
  1366x768. It found two problems:
  - on the saved test plan, "Clear game" under game 2 and then under game 1 each showed "Game N's draft was
    cleared. Undo Dismiss"; Undo brought back game 1 only ("Game 1's draft is back."), and game 2's draft (ten
    picks and a ban) was gone with no way back and no word about it, as App.tsx keeps one cleared game;
  - with T1 vs G2 Esports, ticking the event "LEC - Winter 2025" gave 20 games, and also ticking patch "16.10" gave
    "0 games of G2 Esports in the window" and empty lists, with no word that the ticked event and patch share no
    game and no count beside any box.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.
- Claude Code wrote the eighteenth prompt and saved it word for word in [air/PROMPTS.md](air/PROMPTS.md)
  ("Air 18"): keep every cleared game recoverable, and count the games each window choice would add.

### 2026-12-15: eighteenth Air session (prompt "Air 18")

- Two commits, 02:28 and 02:30, each with the line "Made with Claude Agent in JetBrains Air (PyCharm).":
  - `8be7530`: the cleared games are a list (`addCleared`, `removeCleared` in `web/src/ui/clearedGames.ts`); the
    notice from `clearedListNotice` names them all and offers "Bring back game N" for each, or "Undo" when one is
    left. Replacing the plan, "Bring it back", export, an import error and Dismiss still end the chance for all; a
    new draft for a cleared game ends it for that game with the line `clearedNotice` gave before.
  - `2ed83a4`: `windowChoiceCounts` in `web/src/ui/scoutWindow.ts` gives each event and patch box the number of the
    team's games it would hold with the rest of the window, and `emptyWindowLine` says in words when what is set
    shares no game. The reversed-dates line from Air 15 is unchanged and takes precedence.
- After the commits the agent's own browser check found the "Bring back game 1" and "Bring back game 2" buttons
  touching. It put a space between them in `web/src/App.tsx` and left that uncommitted. Its summary says it tried
  to fold the fix into `8be7530` by moving the branch back, that the permission check blocked this as a history
  rewrite, that it did not try another way, and it asks whether to commit the fix as a third commit
  ([screenshot](jetbrains/2026-12-15-air-18-summary-end.jpg); only the end of the summary was visible). No
  `git stash` was used.

Review by Claude Code, outside the IDE, on the working tree with that uncommitted fix:
- `python -m pytest`: 49 passed. `npm test`: 258 passed in 20 files (246 in 19 before). `npm run build`: OK.
  `python -m burnlist check`: "check: no data files tracked". No `.playwright-mcp/` folder was left.
- In the browser, with the real store on port 8770 at 1366x768:
  - on the saved test plan, "Clear game" under game 2 gave "Game 2's draft was cleared." with Undo; then under
    game 1, "The drafts of games 1 and 2 were cleared." with "Bring back game 1" and "Bring back game 2", 4 px
    apart. "Bring back game 2" gave "Game 2's draft is back. Game 1's draft was cleared." with focus on the
    "Game 2" heading and one button left, labelled "Undo"; it gave "Game 1's draft is back." Both drafts and the
    saved plan were then exactly as before;
  - T1 vs G2 Esports: the five event boxes read 20, 26, 13, 21 and 35 games, adding up to the 115 in the window,
    and the patch boxes also add up to 115. "16.10" read (14) before any tick and (0) after ticking
    "LEC - Winter 2025", when only 15.1 (3), 15.2 (6) and 15.3 (11) were above zero. Ticking it as well gave
    "0 games" and "No game of G2 Esports matches the ticked events and patches together. ..."; the event box then
    read (0). With the event ticked and To set to 2024-01-01 the line named "the ticked events and dates". With
    From after To, only the Air 15 line showed.
- One wording point for a later prompt: after one of two cleared games is brought back, the button left for the
  other reads "Undo" next to "Game 2's draft is back.", which can read as undoing that restore.
- The browser's saved plan was put back afterwards, byte for byte, with no previous-plan key left.
- Asked by the owner, the agent then committed that fix as a third commit, `4a8da13` at 02:42 ("Put a space
  between the "Bring back game N" buttons"), with the Air line and no history rewrite. It changes only
  `web/src/App.tsx`, the same 5 added and 2 removed lines reviewed above. After it, `python -m pytest`: 49 passed;
  `npm test`: 258 passed in 20 files; `npm run build`: OK; `python -m burnlist check`: OK; the tree was clean.
