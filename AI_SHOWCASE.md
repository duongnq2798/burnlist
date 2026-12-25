# How AI was used to build Burnlist

A factual record of how AI coding tools built Burnlist, how their work was checked, and what they got wrong. Every
Air session is logged with its commits and its review in [docs/JETBRAINS.md](docs/JETBRAINS.md), and every prompt
given to the agent in JetBrains Air is kept word for word in [docs/air/PROMPTS.md](docs/air/PROMPTS.md).

## Tools

| Tool | What it did |
|---|---|
| Claude Code (Claude Opus model) in the Claude desktop app | The design, the v1 plan and its implementation (everything up to commit `3e66665`), the README, each Air prompt, the review of every Air session, browser testing, this file, the guides in `docs/`, the scripts that draw the diagrams and take the app screenshots, and the hosted board (`hosting/`), which uses the app unchanged |
| Claude Agent in JetBrains Air, inside PyCharm | 18 sessions, 42 commits: every change to the app after v1. Each of these commit messages carries the line "Made with Claude Agent in JetBrains Air (PyCharm)." |
| PyCharm | The project interpreter and the four shared run configurations (`Burnlist: build`, `serve`, `tests`, `check`), each started from the toolbar and logged |
| ElevenLabs (voice Eric, model eleven_v3; Eleven Music) and Remotion | The demo video only: the voice-over read from `video/narration.json`, its speech-to-text check, the music bed, and the render. Claude Code wrote the `video/` pipeline; Playwright captured the real app |

Claude's "Help improve Claude" setting (use of chats for model training) was off, as the GRID data licence asks for
AI tools.

## The product contains no language model

Burnlist counts. A ban rate is "banned in 22 of 52 games", with a Wilson 95% interval and a small-sample label under
10 games. Every sentence in the app is a template filled with those counts. A coach must be able to trust that a
number is a count and not a guess, so no model writes or ranks anything at run time.

## The loop

The owner set the goal (a second entry, for Category 2) and the rules (no invented data, nothing from GRID in git,
never claim what did not happen). The work then ran in a fixed loop:

1. **Design and v1.** Claude Code wrote the design ([docs/superpowers/specs](docs/superpowers/specs/2026-12-14-burnlist-design.md)),
   the owner approved it, and Claude Code wrote a task-by-task plan with a "Review Focus" list of the inputs most
   likely to break the app, then built v1 from it. A review of v1 led to four fixes in `3e66665`: soft Fearless now
   checks bans against the opponent's burned champions, plan files are checked down to every name and game number,
   the scouting window gained a date range, and replays place sides by game number, because the data skips some.
2. **Find a problem.** With no open finding, Claude Code walked an untested part of the app in a real browser, on
   the real store, by keyboard, at 1366x768 and 375 px wide, and checked numbers against the data with a script
   written apart from the app's code.
3. **Write a prompt.** Usually two problems per prompt (five of the 18 had one, four or five), each with what was
   seen (exact text on screen, the file and line), what done looks like, and "write the test first and watch it
   fail". The prompt also sets the commit rules and asks the agent to check its work in a browser, or to say it
   could not.
4. **The agent fixes it in Air**, in PyCharm, one commit per problem.
5. **Review outside the IDE.** Claude Code read each diff, ran `pytest`, `npm test`, `npm run build` and
   `python -m burnlist check`, checked the change itself in the browser where it shows there, read the agent's
   summary where it was available (not for Air 4, 5, 12 and 15), and logged the result with the numbers it saw.
   Whatever the review found became the next prompt.

The browser's saved plan was copied before each walk and put back byte for byte afterwards, so testing never
changed the owner's data.

## What the agent in Air built

Each line is one session; the full record, with the review of each, is in [docs/JETBRAINS.md](docs/JETBRAINS.md).

| Session | Change |
|---|---|
| Air 1 | Draft entry keys (Enter saves, Escape asks, Backspace steps back); the build skips malformed feeds and rolled-back games and counts each skip once |
| Air 2 | Keyboard focus returns to the search box after the discard question |
| Air 3 | A damaged store is told apart from a missing one; HEAD requests routed like GET; export link timing; run configurations without a Windows-only path |
| Air 4 | Pool win rates and Fearless depth visible without hovering; any player or typed name in a lineup slot; every played game checked against the ones before it |
| Air 5 | Replayed draft actions placed in their standard slots; first pick read by type, not by index |
| Air 6 | Burned champions offered in plan boxes with the reason; a replay's scouting window ends the day before the series |
| Air 7 | An exact name comes first in suggestions; the window button keeps focus |
| Air 8 | Tab stays inside an open pop-up; focus goes back where it came from on close |
| Air 9 | Sponsored team names ("Cloud9 Kia") matched from what a coach types ("Cloud9") |
| Air 10, 11 | A replaced plan is kept with "Bring it back"; "Forget it" lets it go |
| Air 12 | "Clear game" can be undone; the final-game reset option only applies where the rules use it |
| Air 13 | A fresh scouting window when the teams change; the ARIA combobox pattern for both champion searches |
| Air 14 | The replay list says when it is cut; a replay's own side uses the roster that played the series |
| Air 15 | The plan stays readable under a played game; reversed dates are named |
| Air 16 | True wording under standard draft; a Bo5 board fits a laptop screen |
| Air 17 | Imported plans whose games do not fit are refused with the reason; "Go to a game" buttons for a Bo5 |
| Air 18 | Every cleared game can be brought back; each scouting filter box shows how many games it would hold |

Over these sessions the frontend tests grew from 69 to 258 (in 20 files) and the Python tests from 28 to 49.

## Mistakes found by verification

Each of these was found by a check, not by trusting the agent's report.

1. **A replay showed a champion as picked that the data says was banned** (found in the Air 4 review). In two real
   games GRID records two draft actions in the reverse of the standard order. Since v1 the replay had copied actions
   by position, so in T1 vs KT Rolster (LCK Cup 2025) game 2 Zyra, a ban, showed as T1's pick and Jax, the pick, as a
   ban. Air 4's new check made it visible as a false conflict. Air 5 fixed it; Claude Code then replayed all 745
   series through the app's own rules with a temporary test: 0 series with a problem, and in all 1684 games each
   team's picks matched its roster.
2. **Scouting a replayed series counted the series itself and every later game** (found walking the README tour):
   109 games of KT Rolster where a coach on that day would have had 5. A tool that shows a coach the future would
   be useless in a real series. Fixed in Air 6.
3. **Typing "Team Liquid" gave no scouting, silently.** Team names in the data carry sponsors; the store has 112
   games of "Team Liquid Alienware". Fixed in Air 9.
4. **Replacing a plan lost work with no undo** (Air 10), and later **clearing a second game threw away the first
   game's undo** (Air 18): a draft of ten picks and a ban, entered by hand, was gone with no word. Both were found by
   trying the action, not by reading the code.
5. **An imported plan with game 2 entered twice was accepted** and listed four champions twice in the burned strip
   (Air 17).
6. **The agent's own slips**, each reported by the agent itself and checked afterwards: a first test that expected
   the wrong status code (Air 3); shell commands that hung or left a stray empty file outside the repository, which
   it deleted (Air 3, Air 6); a `git stash` used to compare layouts, though it put the change back (Air 16, after
   which the prompts asked it not to); and an attempt to fold a fix into an earlier commit by moving the branch,
   which the permission check blocked. It then stopped and asked instead of trying another way (Air 18).
7. **Process slips, caught before a review was written:** four times the owner reported a session done when the
   prompt had run in another project's window or not at all; each time Claude Code found no new commits, said so,
   and the prompt was run again in the right window. The first session ran in the Sightline window and is logged as
   such.

## What was not left to the AI

- The category, the goal and the house rules were the owner's.
- Product questions that a review left open were put to the owner: for example whether dismissing the "Bring it
  back" notice lets the kept plan go (Air 11), and whether a fix should be a third commit or folded into an earlier
  one (Air 18).
  Smaller choices that a prompt left to the agent are listed in the log.
- Publishing the repository was the owner's decision, after a scan of the whole history found no data file and no
  token.

## How results were verified

- Tests on synthetic inputs only: `tests/feedkit.py` builds feeds in the GRID format with made-up IDs, and the web
  tests use a small fixture store.
- Numbers checked against the data by a separate script: FlyQuest's ban, first-pick and pool counts matched what the
  app's own functions return on the same store (logged before "Air 9").
- Each session's change that shows in the app was repeated in a real browser by Claude Code on the real store,
  with the text on screen quoted in the log; build and server changes were checked against the store and the
  running server.
- `python -m burnlist check` before every commit, so no data file is ever tracked.
- Before the repository went public, a fresh clone was installed from the README alone: tests passed, the store
  built in about 4 minutes with the same counts as the README, and the app served.
