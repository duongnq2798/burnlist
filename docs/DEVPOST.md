# Devpost submission text

The text on [devpost.com/software/burnlist](https://devpost.com/software/burnlist), kept here so the page and the
repository say the same thing. Change both together. Numbers come from the store built on 2026-12-14 from the GRID LoL
data (745 series), from the logged reviews in [JETBRAINS.md](JETBRAINS.md), from [DEMO_SCRIPT.md](DEMO_SCRIPT.md) for
the figures in the video, and from the test runs of 2026-12-25.

| Field | Text |
|---|---|
| Project name | Burnlist |
| Tagline | A Fearless Draft board for League of Legends coaches: plan the whole series, enter each draft in a minute, and scout what the opponent still has left. |
| Category | Category 2: League of Legends (Modular Draft Organizer supporting Fearless Draft rules) |
| Built with | python, typescript, react, vite, vitest, pytest, pycharm, jetbrains-air, claude, grid-esports-data |
| Try it out | https://burnlist.maatonbase.workers.dev/example/ · https://github.com/duongnq2798/burnlist · https://github.com/duongnq2798/burnlist#run-it · https://github.com/duongnq2798/burnlist/blob/main/docs/USER_GUIDE.md |
| Video | https://youtu.be/Fcey_B5Mzmw (2:33) |
| Repository | https://github.com/duongnq2798/burnlist |
| Demo or test build | https://burnlist.maatonbase.workers.dev/example/ |
| Bonus prize | https://github.com/duongnq2798/burnlist/blob/main/AI_SHOWCASE.md |

# Project story

<!-- story:start -->
## Start here

- 🕹️ **Try the board now, nothing to install:** [burnlist.maatonbase.workers.dev/example](https://burnlist.maatonbase.workers.dev/example/). It opens a Bo5 between two made-up teams, two games in
- 🎬 **Demo video (2:33):** [youtu.be/Fcey_B5Mzmw](https://youtu.be/Fcey_B5Mzmw)
- 💻 **Source code (MIT):** [github.com/duongnq2798/burnlist](https://github.com/duongnq2798/burnlist)
- ▶️ **Run it on your machine:** [install steps](https://github.com/duongnq2798/burnlist#run-it). With the official GRID data, this adds scouting and replay
- 📘 **User guide:** [every screen, warning and key](https://github.com/duongnq2798/burnlist/blob/main/docs/USER_GUIDE.md)
- 🧭 **Architecture:** [diagrams, modules, decisions](https://github.com/duongnq2798/burnlist/blob/main/docs/ARCHITECTURE.md)
- 📐 **Method:** [what is counted, and what it cannot tell you](https://github.com/duongnq2798/burnlist/blob/main/docs/METHOD.md)
- 🤖 **AI workflow story (bonus):** [AI_SHOWCASE.md](https://github.com/duongnq2798/burnlist/blob/main/AI_SHOWCASE.md) · [JetBrains session log](https://github.com/duongnq2798/burnlist/blob/main/docs/JETBRAINS.md) · [every Air prompt, word for word](https://github.com/duongnq2798/burnlist/blob/main/docs/air/PROMPTS.md)

The hosted board has the rules, draft entry, the warnings and plan files, but no scouting or replay: the GRID data licence does not allow publishing the data or anything built from it. The video shows the full app on the official data, and the README builds the same thing on your computer.

![Burnlist: under hard Fearless ten more champions are burned after every game, forty before game 5](https://raw.githubusercontent.com/duongnq2798/burnlist/main/docs/diagrams/png/hero.png)

**In one paragraph.** Burnlist is a draft board for a whole Fearless series. Plan every game on one screen: bans, a pick for each role with backups, and what you expect from the opponent. After each game, enter the draft by keyboard. The board shows which champions are gone, and which of your later plans no longer work and why. With the official GRID data it also counts what the opponent bans, first-picks and plays, and what they still have left.

## Inspiration

Under Fearless Draft, a champion picked in one game of a series cannot be picked again in that series. With the hard version of the rule, a Bo5 that goes the distance has 40 champions gone before the last game. So a Bo5 is one plan, not five drafts:

- Which comfort picks do we spend in game 1, and which do we save?
- What will they still have in game 4?
- Does our game 5 still work after what just happened in game 3?

There are only a few minutes between games to answer that. I wanted a board that does the bookkeeping, so the coach can think about the draft.

## Who it helps

- **The coach before a series.** The whole plan is on one screen, and a clash between two games shows while there is time to change it.
- **The analyst between games.** Twenty slots, typed in draft order. The later games are checked again as soon as the draft is saved.
- **The staff scouting an opponent.** Bans, first picks and pools from official match data, with what is still free after the games already played.
- **Any team, with or without data.** The board and the rules need no data at all.

## What it does

![User flow: set up the series, scout them, plan every game, enter the draft after a game, see what burned, fix the plan, go on to the next game, export the plan](https://raw.githubusercontent.com/duongnq2798/burnlist/main/docs/diagrams/png/user-flow.png)

**How it answers the blueprint**

| "Modular Draft Organizer supporting Fearless Draft rules" | In Burnlist |
|---|---|
| Fearless rules | One engine decides what is burned. The board, draft entry, the warnings and the player pools all ask it |
| Modular | Hard Fearless, soft Fearless, standard draft; Bo1, Bo3, Bo5; an option that clears the list for the last possible game; who drafts first is set apart from the side |
| Organizer | A column per game: bans, picks with backups, expected picks, notes. Plans export and import as a file |
| Drafting support | Burned champions are not offered, broken plans are flagged with the reason, and the opponent's habits are counted beside the board |

![The plan board of a Bo5 between two made-up teams: twenty burned champions at the top, two entered games, and three warnings about later picks](https://raw.githubusercontent.com/duongnq2798/burnlist/main/docs/screenshots/plan-board.png)

*The real app without GRID data: made-up teams, drafts typed by hand. [Open this series in your browser](https://burnlist.maatonbase.workers.dev/example/).*

**Each part**

- **Plan board.** A plan that is no longer possible is flagged in place, in words: "Sejuani was picked by Team Alpha in game 1", "you planned Ashe in games 3 and 4", "if they pick Aurora in game 3, it is gone for game 4".
- **Draft entry.** Type, Enter, next slot. Backspace in an empty box takes back the last one. Burned champions are left out of the search, and the list says who picked each one and when. A ban on a champion the opponent can no longer pick does nothing, so it is not offered either.
- **Scouting.** Their bans when drafting first and when drafting second, their first picks, and each player's champions. Every rate shows its count and a Wilson 95% interval, and samples under 10 games are labelled. The window can be narrowed by event, patch and dates.
- **Replay.** Step through a real series game by game. Scouting then counts only the games before that series, as a coach would have had them.
- **Nothing lost between games.** Cleared games can be undone, a replaced plan can be brought back, and a damaged plan file is refused with the reason.

![Three rules, one engine. Alpha picks Azir in game 1. Hard Fearless: neither team can pick Azir in game 2. Soft Fearless: only Alpha cannot. Standard draft: both can](https://raw.githubusercontent.com/duongnq2798/burnlist/main/docs/diagrams/png/fearless-rules.png)

## One real series, as a coach would see it

The video replays Cloud9 Kia against LYON (LCS, 3 October 2026) from Cloud9's side:

- **Before game 1** ([0:28](https://youtu.be/Fcey_B5Mzmw?t=28)). The data holds 89 games of LYON from before that day. Drafting second, they banned Varus in **15 of 48** (31%, 95% interval 20–45%). Drafting first, their most common opening pick was Varus too, in **8 of 41** (20%, 10–34%). The intervals are wide, and the board shows it: a habit to prepare for, not a promise.
- **After game 3** ([0:54](https://youtu.be/Fcey_B5Mzmw?t=54)). 30 champions are burned. LYON's Berserker had played 22 champions before the series; 16 are still free. The two played most, Lucian and Yunara, are gone.
- **Planning game 4** ([1:15](https://youtu.be/Fcey_B5Mzmw?t=75)). Put Ezreal in the bot lane, and the board says Cloud9 Kia picked it in game 1. Plan Azir in games 4 and 5, and it warns that one champion is planned twice.
- **Entering game 5** ([1:31](https://youtu.be/Fcey_B5Mzmw?t=91)). 40 champions are burned. Typing "Luc" finds nothing free, and the board says so.

## What the data build found

`python -m burnlist build` reads all 745 LoL series in the GRID release:

- **1684 games kept, 57 skipped**, each counted once with its reason: 44 in sessions GRID marked invalid, 8 with 19 draft actions, 5 with 18.
- **No champion was picked twice in a series** in the kept games, which is consistent with hard Fearless throughout.
- **In 238 games, all in LCS and LEC 2026, the team on red side drafted first.** A tool that takes "blue drafts first" for granted gets those wrong. Burnlist keeps drafting order apart from the side, in the rules and in the scouting.
- **A player sits in the same roster slot in only 72.39% of player-games.** That is too low to read a role from, so the app shows pools per player and does not guess roles.

## How I built it

![System architecture: GRID feeds are read once into a local store; a local server gives the app and the store to the browser; plans stay in the browser and can be exported](https://raw.githubusercontent.com/duongnq2798/burnlist/main/docs/diagrams/png/system-architecture.png)

- **Reading the data (Python 3.14, standard library only).** The compressed feeds are read as a stream, and the last full state of each session becomes games, drafts and rosters in one local file. Nothing has to be installed to run it, because this Python reads Zstandard by itself.
- **The app (React 18, strict TypeScript, Vite).** The rules, the counts and every decision in the interface are pure functions with tests; the components show what those return. The plan is the only state: burned champions, warnings and pools are worked out from it each time, so they cannot disagree.
- **Checked at the door.** The app checks the store and any plan file down to every name before it uses them. Half of a damaged file would give counts that look right and are not.
- **No language model in the product.** Every sentence with a number is a template filled with counts.

![Data flow: from a GRID feed to a rate with its count, total and interval](https://raw.githubusercontent.com/duongnq2798/burnlist/main/docs/diagrams/png/data-flow.png)

**What happens when a coach enters a draft**

![Sequence: draft entry asks the rules engine for each slot, saves to the plan, and the later games are checked again](https://raw.githubusercontent.com/duongnq2798/burnlist/main/docs/diagrams/png/sequence-diagram.png)

**Tests and checks**

- 49 pytest tests, on made-up feeds in GRID's format, and 258 Vitest tests in 20 files. None needs GRID data.
- A script written apart from the app counted one team's bans, first picks and a player's pool. The app's own functions gave the same counts.
- All 745 series were replayed through the rules engine: no false conflict, and in all 1684 games each team's picks matched its roster.
- `python -m burnlist check` fails if a data file is ever tracked by Git.

## JetBrains tools and what each did

**JetBrains Air, running the Claude Agent inside PyCharm**, made every change to the app after v1: 18 sessions and 42 commits, each marked "Made with Claude Agent in JetBrains Air (PyCharm)". By theme:

- **Keyboard and focus.** Draft entry without a mouse, focus that stays inside a pop-up and goes back where it came from, and the ARIA combobox pattern for both champion searches.
- **Nothing lost.** Undo for every cleared game, "Bring it back" for a replaced plan, and broken plan files refused with the reason.
- **Honest scouting.** A replay that cannot see later games, sponsored team names matched from what a coach types, and a count beside every filter box.
- **Correct drafts.** Replayed actions placed by team and type, and every entered game checked against the ones before it.

**PyCharm** holds the project interpreter and four shared run configurations (`Burnlist: build`, `serve`, `tests`, `check`), committed in `.idea/runConfigurations/`. Each was started from the toolbar and its output logged.

**How one round went** (the bonus-prize story; the long version is in [AI_SHOWCASE.md](https://github.com/duongnq2798/burnlist/blob/main/AI_SHOWCASE.md))

1. Use the app in a real browser, by keyboard, at laptop and phone width, until something is wrong.
2. Write a prompt with two problems: the exact text on screen, the file, what done looks like, and "write the test first and watch it fail".
3. The Claude Agent in Air fixes them in PyCharm, one commit for each problem.
4. Review it outside the IDE: read the diff, run every test again, and repeat the check in the app.
5. Whatever the review finds becomes the next prompt.

**What was not done in JetBrains tools:** the design, v1, the reviews, the documentation, the video and the hosted page around the unchanged app were made with Claude Code in the Claude desktop app. Junie was not used.

## Challenges I ran into

- **The data does not always follow the standard draft order.** In two games GRID records a ban and a pick in reverse. A replay that copied actions by position showed a banned champion as picked. Actions are now placed by team and type.
- **Scouting must not see the future.** A replay first counted the series itself and every later game: 109 games of one team, where a coach on that day had 5. The window now ends the day before the series.
- **Team names carry sponsors.** A coach typing "Team Liquid" got no scouting and no warning, because the data says "Team Liquid Alienware". The form now offers the data's names.
- **Losing work between games is the worst failure.** Replacing a plan, clearing a second game and importing a broken file each lost or corrupted work in testing. Each now keeps the work or refuses with the reason.
- **The data licence.** GRID data cannot be passed on, so the store is built on your machine, and the app pictures on this page use made-up teams.

## Accomplishments that I'm proud of

- A full Bo5 can be run from the keyboard, with the burned list and the warnings up to date after every game.
- The board is useful on its own, with no data and no account, so anyone can open it from a link.
- The record is honest: every JetBrains Air session, its commits, its review and the mistakes found are in the repository.

## What I learned

- Fearless changes the unit of planning from a game to a series, so the tool has to show the whole series at once.
- Test the product, not only the code. Most real problems were found by using the app on real data.
- An AI agent works best with a narrow prompt that can be checked, and an independent review after it.

## What's next for Burnlist

- Putting it in front of a coaching staff, and changing what they do not use.
- A shared live board for the staff during a series.
- Scouting from a team's own scrims, brought in through the same format.
- Pools by role, once roles can be read reliably from the data.

Match data is provided by GRID. League of Legends is a trademark of Riot Games, Inc. This project is not endorsed by Riot Games, GRID, Cloud9 or JetBrains.
<!-- story:end -->

# Additional info

## If it existed before

```text
Not applicable: the project is new. It was built during the submission period: the repository's first commit is dated 2026-12-14, and the history shows every step since: https://github.com/duongnq2798/burnlist/commits/main

It uses open-source libraries (React, Vite, Vitest, pytest) and the official GRID data release.
```

## Testing instructions

```text
QUICK LINKS
- Try the board now, nothing to install: https://burnlist.maatonbase.workers.dev/example/
- Demo video (2:33), the same flow as below: https://youtu.be/Fcey_B5Mzmw
- Source code: https://github.com/duongnq2798/burnlist
- Install steps with copy buttons: https://github.com/duongnq2798/burnlist#run-it
- User guide and fixes for common problems: https://github.com/duongnq2798/burnlist/blob/main/docs/USER_GUIDE.md
- The attached PDF holds the guide, the architecture and the method in one file.

No credentials, accounts or API keys are needed. The GRID data licence does not allow hosting the data or anything built from it, so the hosted board has no scouting or replay. Those run on your machine (part B).

IN ONE MINUTE, IN YOUR BROWSER
1. Open https://burnlist.maatonbase.workers.dev/example/ : a Bo5 between two made-up teams, two games in.
2. Read the three warnings in games 3 and 4. Change a pick and watch its warning go.
3. Press Enter game 3 draft. Type Azir: it was picked in game 1, so it is not offered. Type a free champion and press Enter; it moves to the next slot.
4. Press Escape and choose Discard, then press New series to see the rules: hard Fearless, soft Fearless, standard draft, and the last-game option.
Your plans stay in your browser. Export plan and Import plan move them as a file.

TO INSTALL IT, YOU NEED
Python 3.14 or newer, Node.js 20 or newer, Git. Developed and tested on Windows; the macOS and Linux commands are the same steps, not yet tried there.

PART A: THE SAME BOARD ON YOUR MACHINE (a few minutes, most of it downloads)
1. Install (Windows PowerShell):
   git clone https://github.com/duongnq2798/burnlist.git
   cd burnlist
   py -3.14 -m venv .venv
   .venv\Scripts\python -m pip install -e ".[dev]"
   cd web
   npm ci
   npm run build
   cd ..
   .venv\Scripts\python -m burnlist serve
   macOS or Linux: python3.14 -m venv .venv, then .venv/bin/python instead of .venv\Scripts\python.
2. Open http://127.0.0.1:8770
3. Press Import plan and choose docs/examples/example-plan.json: the same series as on the hosted board.

PART B: SCOUTING AND REPLAY, WITH THE GRID DATA (about 360 MB to download, then a 3 to 4 minute build)
1. In the folder that holds burnlist:
   git clone --filter=blob:none --sparse https://github.com/cloud9esports/stl-hackathon-2026-grid-starter.git
   cd stl-hackathon-2026-grid-starter
   git sparse-checkout set lol
   cd ../burnlist
2. .venv\Scripts\python -m burnlist build
3. .venv\Scripts\python -m burnlist serve, and reload the page.
4. Press Replay a real series. The filter already reads Cloud9. Choose the LCS series of 2026-10-03, "as Cloud9 Kia": the one in the video.
5. Read LYON's bans, first picks and pools: only games before that series are counted.
6. Press Show the real game 1, then 2 and 3. The burned list grows and the pools strike out what is gone.
7. Put Azir as mid in games 4 and 5: the warning appears at once.
8. Press Enter game 5 draft and type Luc: Lucian is not offered, because he is burned.

CHECKS
- .venv\Scripts\python -m pytest: 49 tests on made-up feeds, no GRID data needed.
- In web/: npm test runs 258 frontend tests.
- .venv\Scripts\python -m pytest hosting: 12 tests of the hosted build and its check for GRID data.
- .venv\Scripts\python -m burnlist check: fails if a data file is tracked by Git.
- In PyCharm: the run configurations Burnlist: build, serve, tests and check.

IF SOMETHING GOES WRONG
- "requires a different Python" or "No module named 'compression'": the Python in use is older than 3.14.
- "no LoL series index": the data folder is not next to the burnlist folder. Move it, or set STL_DATA_DIR to its path.
- Port 8770 is taken: python -m burnlist serve --port 8771
```

## Technology requirement

```text
After a first version built with Claude Code, every change to the Burnlist app was made by the Claude Agent in JetBrains Air, running inside PyCharm, on the official GRID League of Legends data. The evidence is in the repository:
- Session log with dates, commits, reviews and screenshots: https://github.com/duongnq2798/burnlist/blob/main/docs/JETBRAINS.md
- Every prompt given to Air, word for word: https://github.com/duongnq2798/burnlist/blob/main/docs/air/PROMPTS.md
- 42 commits carry the line "Made with Claude Agent in JetBrains Air (PyCharm)".

JETBRAINS AIR (Claude Agent, inside PyCharm)
Air made every change to the app after v1, in 18 sessions:
- Draft entry by keyboard: Enter, Backspace and Escape, focus that stays where it belongs, and the ARIA combobox pattern for both champion searches.
- The rules: every entered game checked against the ones before it, replayed actions placed by team and type, and true wording under a standard draft.
- Scouting: a replay that counts only earlier games, sponsored team names matched from what a coach types, player win rates and game numbers, and a count beside every filter box.
- Nothing lost: undo for cleared games, a replaced plan that can be brought back, and broken plan files refused with the reason.
- The build: malformed feeds and rolled-back games are skipped, and each skip is counted once.
Over these sessions the frontend tests grew from 69 to 258 and the Python tests from 28 to 49.

PYCHARM
- The project interpreter.
- Four shared run configurations (Burnlist: build, serve, tests, check), committed in .idea/runConfigurations/, so anyone who opens the project can run it from the toolbar.

GRID DATA
- The build reads all 745 LoL series of the official release into a local store of 1684 games. Scouting and replay use nothing else.

HOW WE WORKED
Most prompts described two problems, usually seen in the running app (the first ones came from the review of v1), and asked for the test first. Air fixed them, about one commit for each problem. Every session was then reviewed outside the IDE: the diff was read, all tests were run again and the change was checked in the app or on the data.

TO BE TRANSPARENT
The design, v1, the reviews, the documentation, the video and the hosted page (hosting/, which uses the app unchanged) were made with Claude Code in the Claude desktop app. docs/JETBRAINS.md records which work was done where. Junie was not used.
```

## Methodology

```text
Burnlist does two things: it applies the draft rules of a series exactly, and it counts what an opponent has done. The method is fixed rules and counting. No language model takes part, and nothing is predicted.

Full write-ups:
- Method and limits: https://github.com/duongnq2798/burnlist/blob/main/docs/METHOD.md
- Diagrams and design decisions: https://github.com/duongnq2798/burnlist/blob/main/docs/ARCHITECTURE.md

1. DATA
The build reads the official GRID LoL release: 745 series, January 2025 to October 2026. It keeps the last full state of each session in a feed; a later valid session replaces an earlier one for the same game. A game needs a complete draft of 20 actions. 1684 games are kept and 57 skipped, each with one reason: 44 in sessions GRID marks invalid, 8 with 19 actions, 5 with 18.

2. WHO DRAFTED FIRST
This is worked out from the draft, not assumed from the side: it is the team whose actions fit the standard order best. In 238 games, all in LCS and LEC 2026, it was the red side.

3. THE RULES
One function returns the champions a team cannot pick in a game, each with who picked it and when. Hard Fearless burns a pick for both teams, soft Fearless for the team that picked it, a standard draft for nobody. Bans never burn. Draft entry, the warnings on the plan and the player pools all use this function.

4. SCOUTING
- Bans: games where the champion is among the team's first three bans, counted separately for drafting first and second.
- First pick: games where the team opened with the champion, out of its games drafting first.
- Pools: the champions a player has played, and which of them are still free in this series.
The coach sets the window by event, patch and dates. A replayed series counts only games before that series.

5. UNCERTAINTY
Every rate shows its count, its total and a Wilson 95% interval, which stays sensible for small samples. Under 10 games it is labelled a small sample; with none it says "no games".

6. CHECKS
- A script written apart from the app gave the same counts for one team's bans, first picks and a player's pool.
- All 745 series were replayed through the rules engine: no false conflict, and in all 1684 games the picks matched the rosters.
- 49 Python and 258 TypeScript tests run on made-up data.

LIMITS
- A pool is what a player has played in this data, never what they will pick. Scrims and solo queue are not in it.
- A win rate mixes player, team, opponent and patch. It is a correlation.
- The interval treats games as independent; games of one series are not quite.
- Roles are not shown: a player keeps the same roster slot in only 72.39% of player-games.

EXAMPLE
LYON before its series on 3 October 2026: 89 games. Drafting second, Varus was among its first three bans in 15 of 48 games (31%, 95% interval 20-45%). Drafting first, it opened with Varus in 8 of 41 (20%, 10-34%).

HOW THIS SOLVES THE CATEGORY'S PROBLEM
A Fearless series is one plan across up to five drafts. Burnlist keeps that plan consistent with the rules after every game, says in words what broke and why, and puts the opponent's counted habits, with what they still have left, beside it.
```

## AI tools

```text
The full story, including the mistakes found and how each was caught: https://github.com/duongnq2798/burnlist/blob/main/AI_SHOWCASE.md

- Claude Code (Anthropic), in the Claude desktop app: the design, v1, each Air prompt, the review of every Air session, browser testing, the documentation, the scripts that draw the diagrams and make the video, and the hosted page around the unchanged app.
- Claude Agent in JetBrains Air (inside PyCharm): every change to the app after v1, in 18 sessions and 42 commits. The prompts are in docs/air/PROMPTS.md, word for word.
- ElevenLabs: the AI voice (Eric, eleven_v3), its speech-to-text check and the Eleven Music instrumental in the demo video.

What the owner decided: the category, the goal, the rules (no invented data, a count behind every rate), the open product questions, and what to publish.

There is no AI in the product: every sentence with a number is a template filled with counts. The "Help improve Claude" setting was off, as the data licence asks for AI tools.
```

## Contribution

```text
Solo entry. I chose the category and the goal, set the rules the tool must follow (no invented data, a count and an interval on every rate, nothing from GRID in the repository), approved the design, ran the JetBrains Air sessions in PyCharm, made the product decisions the AI tools put to me, and decided what to publish.
```

## Image gallery

| Image | Caption |
|---|---|
| `docs/screenshots/plan-board.png` | The plan board: twenty burned champions, two games entered, three warnings about later picks. Made-up teams, no GRID data. |
| `docs/screenshots/draft-entry.png` | Entering game 3 by keyboard. Burned champions are not offered, and the list says who picked each one. Made-up teams, no GRID data. |
| `fearless-rules` diagram | One engine, three rules: what a pick burns under hard Fearless, soft Fearless and a standard draft. |
| `user-flow` diagram | How a coach uses it, from setting up the series to sharing the plan. |
| `system-architecture` diagram | The feeds are read once into a local store; the rules and counts run in the browser. |
| `data-flow` diagram | From a GRID feed to a rate with its count and interval. |
| `component-architecture` diagram | Screens on top, pure functions with tests below, Python for the data. |
| `sequence-diagram` diagram | What happens when a draft is entered between games. |
| `docs/jetbrains/` screenshot | PyCharm with JetBrains Air: the Claude Agent's summary at the end of session 18. |
