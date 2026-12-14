# JetBrains usage

**Status (2026-12-14): two Air sessions so far.** Commits `b8fe017`, `62dbf9a`, `637908a` and `8801f81` (prompt
"Air 1") and `6ed04ce` (prompt "Air 2") were made by the Claude Agent in JetBrains Air. Everything up to commit `3e66665`, and
the prompt itself, was written by Claude Code in the Claude desktop app. The shared run configurations in
`.idea/runConfigurations/` (`Burnlist: build`, `serve`, `tests`, `check`) and `AGENTS.md` were written outside
the IDE, to prepare the project for PyCharm and JetBrains Air. This file records what actually happened, with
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
