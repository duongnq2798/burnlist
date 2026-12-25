# User guide

For coaches and analysts: how to take a series from the first plan to the last draft. To try the board without installing, open the [hosted board](https://burnlist.maatonbase.workers.dev/example/); to install Burnlist, see [Run it](../README.md#run-it). To see it in use, watch the [demo video (2:33)](https://youtu.be/Fcey_B5Mzmw).

<img src="diagrams/user-flow.svg" width="100%" alt="User flow: set up the series, scout them, plan every game, enter the draft after a game, see what burned, fix the plan, go on to the next game, export the plan. Or replay a real series.">

The pictures below show the app without the GRID data. The teams are made up and the drafts were typed by hand. To follow along, open the [hosted board with this series](https://burnlist.maatonbase.workers.dev/example/), or press **Import plan** in your own install and choose [`docs/examples/example-plan.json`](examples/example-plan.json).

## 1. Set up the series

<img src="screenshots/series-setup.png" width="100%" alt="The New series form: our team, the opponent, the format, the draft rule, and the option to clear the burned list for the last possible game.">

- **Our team** and **Opponent**: any name works. With the GRID data, a name from the list also brings that team's games. Names in the data often carry a sponsor, so typing "Cloud9" offers "Cloud9 Kia".
- **Format**: Bo1, Bo3 or Bo5.
- **Draft rule**: hard Fearless burns a pick for both teams, soft Fearless only for the team that picked it, and a standard draft burns nothing.
- **Clear the burned list for the last possible game**: for formats where game 3 of a Bo3 or game 5 of a Bo5 starts fresh.

Starting a new series over a plan with work in it keeps the old one: the notice at the top offers **Bring it back**.

## 2. Plan every game

<img src="screenshots/plan-board.png" width="100%" alt="The plan board. The burned list is at the top; games 1 and 2 show the drafts that were entered with our plan under them; games 3 to 5 show our plans and the warnings.">

Each game has its own column.

- **Side and first draft** are two separate settings, because the team on red side sometimes drafts first.
- **Our bans**: up to five.
- **Our picks**: a main pick for each role and up to three backups.
- **Expected from** the opponent: what you think they will take. It is used to warn you about later games.
- **Notes**: anything else.

Type in a box to search; Enter or a click chooses. Burned champions come last in the list, struck through, with the reason.

**What the warnings mean**

| You see | It means |
|---|---|
| Sejuani was picked by Team Alpha in game 1 | You planned a champion that is already burned |
| you planned Ashe in games 3 and 4 | The same main pick in two games; you can only play it once |
| if they pick Aurora in game 3, it is gone for game 4 | You expect them to take it before you need it (dashed line, hard Fearless only) |

Warnings never block you. They are there so you can swap in a backup while there is time.

## 3. Enter the draft between games

<img src="screenshots/draft-entry.png" width="100%" alt="Draft entry for game 3. Eight of twenty slots are filled. Searching for azir finds no free champion, and the list below says who picked each burned champion, and in which game.">

Press **Enter game N draft**. The slots follow the tournament draft order, and the box always asks for the next one.

| Key | What it does |
|---|---|
| Letters, then **Enter** | Puts the highlighted champion in the slot and moves on |
| **↑** **↓** | Moves through the matches |
| **Backspace** in an empty box | Takes back the last slot |
| **Enter** with every slot set | Saves the game |
| **Escape** | Closes; asks first if you changed something |

**No ban** leaves a ban slot empty. Click any slot to go back to it. The search leaves out champions the team cannot pick and, for a ban, champions the opponent could not pick anyway. **Save** stays off until all ten picks are in and nothing is wrong, and the line beside it says what is missing.

After saving, the burned list grows and the later columns are checked again. Your plan for that game stays under the real draft, so you can compare them. **Edit draft** reopens it, and **Clear game** removes it with an **Undo**.

## 4. Scout the opponent

This needs the GRID data. The panel beside the board shows the opponent; the switch at the top shows your own team.

- **Bans when drafting first**, and **second**: how often a champion is among the team's first three bans. The six most frequent are listed.
- **First pick of the draft**: in the games where they drafted first.
- **Player pools**: how many champions a player has played in the window, for any team, and the eight played most. What is burned in this series is struck through, and a line says how many are still free. Open **Win rates and game numbers** to see in which game of a series each was played.
- **Lineup**: the opponent's latest five; in a replay, the five who started game 1 of that series. Type another name to replace a player.

Each row shows the count and the total, such as `22/52`. The bar shows the 95% interval; hover over the row for the full sentence. Fewer than 10 games is called a small sample.

Open the line that says how many games are **in the window** to narrow it by event, date or patch. The number by each box is how many games it would hold with the rest of the window as it is.

## 5. Replay a real series

This needs the GRID data too. Press **Replay a real series**, type a team or an event, and choose which side to see it from. Then press **Show the real game 1**, and so on.

Scouting counts only games before that series, as a coach would have had them on the day. One button switches to every game in the data. You can plan the later games as you go.

## 6. Share the plan

**Export plan** saves a file with your plans and the games you entered by hand. **Import plan** opens one, and refuses a file that is damaged or does not fit together, with the reason. Games replayed from GRID data are left out of the file, because the licence does not allow sharing them.

Plans are kept in this browser only. Another browser, or a private window, starts empty.

## If something goes wrong

| Symptom | What to do |
|---|---|
| `requires a different Python`, or `No module named 'compression'` | The Python in use is older than 3.14. Check with `python --version` and create `.venv` again with 3.14 |
| `serve: no built app at …` | Run `npm ci` and `npm run build` in `web/` |
| `build: no LoL series index at …` | The GRID folder is not next to `burnlist`. Move it, or set `STL_DATA_DIR` or `--data` to its path |
| "No GRID store found, so scouting and replay are off" | Expected without the data. With it, run `python -m burnlist build` and reload |
| "The GRID store could not be read" | Run `python -m burnlist build` again and reload |
| "… is not a team name in the GRID data" | Choose one of the names offered, or go on without scouting |
| Port 8770 is taken | `python -m burnlist serve --port 8771`. The browser keeps plans per address, so export yours first |
