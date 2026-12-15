# Demo video script (under 3:00)

What the rules ask of the video: under 3 minutes, public on YouTube, English, the product shown working, and no
third-party music or trademarks used without permission.

Every number and line of text below was read from the running app on 2026-12-15, with the store built on
2026-12-14 from the GRID LoL data, at 1366x768. If the store is rebuilt, walk the path again and re-read them.
Showing these figures in a hackathon demo is allowed by the GRID data licence; the captures themselves are not
committed to the repository.

**Narration:** about 350 words over 2:52, at no more than about 150 words a minute, with a few seconds to spare.

## Before recording

- Build the store (`python -m burnlist build`) and start the app (`python -m burnlist serve`); open
  http://127.0.0.1:8770 at 1366x768 or larger.
- Start from an empty board, so no earlier plan is replaced during the take. If the browser already holds a plan
  you want to keep, export it first.
- Use the keyboard where the script says so: the keyboard is part of what is shown.

## Script

| Time | On screen | Narration |
|---|---|---|
| 0:00–0:15 | The app's empty board for a Bo5, then the title "Burnlist". | Fearless Draft changed how a series is planned. A champion picked in game one is gone for the rest of the series. So a Bo5 is one plan, not five drafts, with only minutes between games. |
| 0:15–0:28 | **Replay a real series**; the filter reads "Cloud9"; the row "2026-10-03 LCS - Split 3 2026, 4 games"; the cursor picks **as Cloud9 Kia**. The title reads "Cloud9 Kia vs LYON Bo5, hard Fearless". | This is Burnlist, a draft board for the whole series. Let's replay a real one from official GRID data: Cloud9 Kia against LYON, in the LCS, on the third of October 2026. |
| 0:28–0:55 | The scouting panel on LYON: "Games before this series (3 Oct 2026), as a coach would have had them.", "89 games of LYON in the window". Highlight, in turn: Bans when drafting second, Varus 15/48; First pick of the draft, Varus 8/41 and Rumble 7/41; the bar with its interval; "Out of 41 games." | First, scouting. Burnlist counts only the games played before that day, as a coach would have had them: eighty-nine games of LYON. Drafting second, they banned Varus in fifteen of forty-eight. Their most common first pick is Varus too, eight of forty-one. Every rate shows its count and a ninety-five percent interval, and small samples are labelled. |
| 0:55–1:18 | **Show the real game 1**, **2**, **3**, one after the other. The burned strip grows game by game ("Picked champions are burned for both teams."). Then the first LYON pool, Berserker: "22 of 22 champions still free" before, "16 of 22 champions still free" after game 3, with Lucian and Yunara at the top, struck through. | Now the series itself. Game one, game two, game three. The burned list grows, and every LYON player's pool shrinks with it. The two champions Berserker has played most, Lucian and Yunara, are gone. Sixteen of twenty-two are still free. |
| 1:18–1:41 | In game 4, by keyboard: type "Ezreal" in the bot pick and press Enter; the column shows "Ezreal was picked by Cloud9 Kia in game 1". Then "Azir" in the mid pick of game 4 and of game 5; game 5 shows "you planned Azir in games 4 and 5". | Planning game four, I put Ezreal in the bot lane. The board flags it at once: Ezreal was picked by Cloud9 Kia in game one. Plan Azir for mid in both game four and game five, and it warns you that Azir can only be played once. |
| 1:41–2:05 | **Show the real game 4**: the played draft, and under it "Our plan" with Mid Azir and Bot Ezreal. Then **Enter game 5 draft**; type "Luc": "No free champion matches “Luc”. It may be burned or already in this draft."; then the line "40 champions are burned for LYON, so banning them does nothing". | When game four has been played, our plan stays under the real draft, so the staff can compare. Between games, the analyst types the next draft: twenty slots in draft order, type a name, press Enter. Burned champions are not offered, and the board says why: forty are already burned. |
| 2:05–2:25 | **New series**: the "Draft rule" choices "Hard Fearless: picks burn for both teams", "Soft Fearless: picks burn for the team that picked", "Standard draft", and "Clear the burned list for the last possible game". Then **Export plan**. | The rules are modular: hard Fearless, soft Fearless, standard draft, and an option that clears the list for the last possible game. One rules engine drives the board, the search and every warning. And a plan exports as a file for the rest of the staff. |
| 2:25–2:44 | PyCharm with the Burnlist project and an Air session; the four run configurations. Cards: "18 JetBrains Air sessions", "42 commits by the Claude Agent", "307 tests (49 Python + 258 TypeScript)". | I built Burnlist in PyCharm. In the JetBrains Air app, the Claude Agent made every change after version one: eighteen sessions and forty-two commits, each one reviewed outside the IDE, with every test run again. |
| 2:44–2:52 | The title "Burnlist", the line "Plan the whole series.", the repository URL github.com/duongnq2798/burnlist, and the credit "Match data: GRID. League of Legends is a trademark of Riot Games, Inc." | Burnlist. Plan the whole series, not just the next game. |

## Shot notes

- Hold the cursor still while a number is read, so a judge can read it too.
- The 2:25 line says "with every test run again" rather than "tested in a real browser": the build and server
  changes were checked against the store and the running server, not in a browser.
- No game footage, Riot artwork or Riot music: the app shows champion names only. Use no music, or music you have
  the rights to.
- The cards in the 2:25 shot come from `docs/JETBRAINS.md` (18 sessions, 42 commits marked "Made with Claude Agent
  in JetBrains Air (PyCharm).") and the test runs of 2026-12-15 (49 pytest, 258 Vitest in 20 files). Re-count them if
  more Air sessions happen before recording.
- After the video is public, put its link in the README and in the "Video" line of `docs/DEVPOST.md`.

## How the video is made

The video is built from this script by `video/` (see `video/README.md`): Playwright drives the real app on the
real store and captures each shot, ElevenLabs reads `video/narration.json` (the narration above) and writes the
music, and Remotion composes and renders it. The recorded take runs 2:33, shorter than the 2:52 planned above,
because the voice reads faster than the planning rate. The captures, the audio and the render are git-ignored.

Published on YouTube on 2026-12-15: https://youtu.be/Fcey_B5Mzmw. The upload is a smaller encode of the render
(x264 CRF 30, 9.6 MB, still 1920x1080).
