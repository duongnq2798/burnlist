# JetBrains usage

**Status (2026-12-14): one Air session so far.** The four commits `b8fe017`, `62dbf9a`, `637908a` and `8801f81`
were made by the Claude Agent in JetBrains Air from the prompt "Air 1". Everything up to commit `3e66665`, and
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
- **Not recorded here:** the model the agent used, and a screenshot of the session. This repository's `.idea/`
  holds only the shared run configurations, so the repository itself does not show which IDE window hosted Air.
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
  in [air/PROMPTS.md](air/PROMPTS.md) ("Air 2"). Air has not run it yet.
