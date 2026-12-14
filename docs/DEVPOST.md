# Devpost submission text

Paste each section into the matching Devpost field. Numbers come from the store built on 2026-12-14 from the GRID
LoL data (745 series), from the logged reviews in [JETBRAINS.md](JETBRAINS.md), and from the test runs of
2026-12-15. Re-read them if the store is rebuilt.

**Project name:** Burnlist

**Tagline:** A Fearless Draft board for League of Legends coaches: plan the whole series, enter each draft in a
minute, and scout what the opponent still has left.

**Category:** Category 2: League of Legends (Modular Draft Organizer supporting Fearless Draft rules)

**Repository:** https://github.com/duongnq2798/burnlist

**Video:** (link to be added once the demo is recorded)

---

## Inspiration

Under Fearless Draft, a champion picked in one game of a series cannot be picked again in that series. A Bo5 is
no longer five drafts but one plan: which comfort picks to spend in game 1, which to save, and what the opponent
will still have in game 4. Between games there are only a few minutes, and today that plan lives in spreadsheets
and notes that someone updates by hand. I wanted a board that does the bookkeeping, so the coach can think about
the draft.

## What it does

- **Plan the series.** One column per game: our bans, our picks per role with backups, the picks we expect from the
  opponent, and notes. A plan that is no longer possible is flagged in place with the reason, for example "Azir was
  picked by the opponent in game 1" or "you planned Ahri in games 4 and 5".
- **Enter a draft between games by keyboard.** Twenty slots in draft order: type, Enter, next slot. Burned
  champions are left out of the search, with the reason they are gone.
- **Modular rules.** Hard Fearless (picks burn for both teams), soft Fearless (for the team that picked), standard
  draft, and an option that clears the burned list for the last possible game. Every rule is one engine, so the
  board, the search and the warnings always agree.
- **Scout the opponent from official GRID data.** Their bans when drafting first and when drafting second, their
  first picks, and each player's champion pool, with what is still free after the games already played. Every rate
  shows its count and a Wilson 95% interval ("banned in 22 of 52 games"), and samples under 10 games are labelled.
  The window can be narrowed by event, patch and dates, and each box shows how many games it would hold.
- **Replay a real series** from the data, game by game, and watch the burned list grow. Scouting during a replay
  counts only the games before that series, as a coach would have had them.
- **Share plans as files.** Export and import, with your own plans and hand-entered games only.
- **Works without the data.** The board, rules, draft entry and plan files work by hand; scouting and replay need
  the GRID data.

## What the data build found

`python -m burnlist build` reads all 745 LoL series in the GRID release:

- 1684 games kept, 57 skipped and counted (44 in sessions GRID marked invalid, 8 with 19 draft actions, 5 with 18).
- No champion was picked twice in a series in the kept games: the data is consistent with hard Fearless throughout.
- In 238 games, all in LCS and LEC 2026, the team on red side made the first ban and first pick. So Burnlist tracks
  who drafts first separately from the side, and its rules and scouting follow the drafting order.
- A player sits in the same roster slot in 72.39% of player-games, so roster order is not a reliable role. The app
  shows pools per player, without guessing roles.

## How I built it

- **Python 3.14, standard library only**, streams the `.zst` feeds into one local store, `.cache/store.json`
  (git-ignored), and serves the app on 127.0.0.1.
- **React 18 and TypeScript (strict), built with Vite.** The rules engine, the scouting statistics and every
  decision in the interface are pure functions with tests; the components only show what those return.
- **Tests:** 49 pytest tests on synthetic feeds in the GRID format with made-up IDs, and 258 Vitest tests in 20
  files.
- **Numbers checked twice.** A script written apart from the app counted one team's bans, first picks and a
  player's pool in the store; the app's own functions returned the same counts. A replay of every series through
  the rules engine found no false conflict.
- **No language model in the product.** Every sentence is a template filled with counts.

## JetBrains tools and what each did

- **JetBrains Air, running the Claude Agent inside PyCharm,** made every change to the app after v1: 18 sessions and
  42 commits, each marked "Made with Claude Agent in JetBrains Air (PyCharm).". Each session got a written prompt
  with two problems found in a real browser, asked for the failing test first, and ended with the agent checking its
  own change in a browser (or say that it could not). Its work included keyboard-only draft entry, focus handling in pop-ups, the ARIA
  combobox for both champion searches, undo for cleared games, refusing broken plan files, and the scouting window's
  per-box counts. Every prompt is in `docs/air/PROMPTS.md`.
- **PyCharm** holds the project interpreter and four shared run configurations (`Burnlist: build`, `serve`,
  `tests`, `check`), committed in `.idea/runConfigurations/`; each was started from the toolbar and its output
  logged.
- Every session, its commits and its independent review are logged in `docs/JETBRAINS.md`, with screenshots of the
  agent's summaries.

## Challenges I ran into

- **The data does not always follow the standard draft order.** In two games GRID records a ban and a pick in the
  reverse order. A replay that copied actions by position showed a banned champion as picked. Actions are now
  placed by team and type, and a replay of all 1684 games matches every team's roster.
- **Scouting must not see the future.** A replay first counted the series itself and every later game (109 games
  of one team where a coach on that day had 5). The window now ends the day before the series.
- **Team names carry sponsors** ("Cloud9 Kia", "Team Liquid Alienware"). A coach typing "Team Liquid" got no
  scouting and no warning; the form now offers the data's names.
- **Losing work between games is the worst failure.** Replacing a plan, clearing a game twice and importing a
  broken file each lost or corrupted work in testing. Each now keeps the work recoverable or refuses with the reason.

## Accomplishments that I'm proud of

- A full Bo5 can be run from the keyboard: enter each draft, see the burned list and the conflicts at once.
- Every rate in the app is a count with its interval, and the scouting counts were checked against the data by a
  separate script.
- An honest record: every AI session, every review and every mistake is logged, including the ones that were mine.

## What I learned

- Fearless changes the unit of planning from a game to a series, and the tool has to show the whole series at once.
- Test the product, not only the code: most real problems were found by using the app on real data, by keyboard,
  at laptop and phone widths.
- An AI agent works best with a narrow, checkable prompt and an independent review after it.

## What's next for Burnlist

- Shared live boards for a coaching staff during a series.
- Scouting from a team's own scrim data, entered or imported in the same format.
- Champion-pool depth per role once roles can be read reliably from the data.

## Built with

Python, TypeScript, React, Vite, Vitest, pytest, JetBrains PyCharm, JetBrains Air, Claude Agent, Claude Code, GRID
esports data.

## Try it

Clone https://github.com/duongnq2798/burnlist and follow the README: install, then `python -m burnlist build`
(about 4 minutes on the GRID LoL data) and `python -m burnlist serve`, and open http://127.0.0.1:8770. Without the
data, skip `build`: the board, rules and draft entry still work. The data is not in the repository and the app is
not hosted publicly, because the GRID data licence allows hackathon use only.

League of Legends is a trademark of Riot Games, Inc. This project is not endorsed by Riot Games. Match data is
provided by GRID.
