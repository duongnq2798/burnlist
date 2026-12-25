# Method and limits

What Burnlist counts, how, and what the numbers cannot tell you. Nothing here is a prediction, and no language model takes part.

## The data

`python -m burnlist build` reads the official GRID League of Legends release: 745 series, January 2025 to October 2026.

1. **One state per session.** A feed describes a series as a stream of messages. Burnlist keeps the last full state of each session in it. When there are several sessions, a later valid one replaces an earlier one for the same game, and a game rolled back in it is dropped.
2. **Only complete drafts.** A game needs all 20 actions, each with a team and a champion.
3. **Every skip is counted once, with its reason.** 1684 games are kept and 57 skipped: 44 in sessions GRID marks invalid, 8 with 19 draft actions and 5 with 18.
4. **Who drafted first is worked out, not assumed.** It is the team whose actions fit the standard draft order best. In 238 games, all in LCS and LEC 2026, that was the red side.

The build reports what it checked instead of hiding it:

| Check | Result |
|---|---|
| Feed lines that could not be read | 0 |
| Champions picked twice in one series | 0, consistent with hard Fearless throughout |
| Games whose picks do not match the champions played | 0 |
| Games that differ from the standard draft order | 2, each in one pair of actions |
| Player-games in the player's usual roster slot | 72.39%, too low to read a role from |

In the two out-of-order games, a replay places each action by team and type, so a ban is never shown as a pick.

## The rules

<img src="diagrams/fearless-rules.svg" width="100%" alt="What a pick burns under each rule: hard Fearless for both teams, soft Fearless for the team that picked, standard draft for nobody. Bans never burn.">

`unavailable(rules, played, team, game)` in `web/src/rules/engine.ts` returns the champions a team cannot pick, each with who picked it and in which game. Everything else follows from it:

- **Draft entry** checks a pick against the picker's list. A ban is checked against the opponent's, since banning what they cannot pick does nothing.
- **The plan board** checks bans, main picks and backups against what is already burned. It also warns when the same main pick is planned in two games and, under hard Fearless, when you expect the opponent to take a champion before you need it.
- **Player pools** strike out what is burned for that team in the next game.

## The scouting numbers

All of them count the games in the window you set: events, dates (both ends included) and patches. A replayed series starts with a window that ends the day before it.

| Number | Counted | Out of |
|---|---|---|
| Bans when drafting first, or second | Games where the champion is among the team's first three bans | The team's games in that drafting position |
| First pick of the draft | Games where the team opened with that champion | The team's games drafting first |
| Player pool | Games the player played on that champion, for any team | (a plain count) |
| Win rate in the pool | Those games that were won | The player's games on that champion |
| Still free | Champions in the pool that are not burned | Champions in the pool |

**Intervals.** Every rate has a Wilson score interval at 95% (z = 1.96). It behaves well when the count is close to zero or to the total, which is common with few games. Under 10 games the rate is labelled a small sample; it is still shown, because a coach may have nothing better.

## How the counting was checked

- A script written apart from the app counted one team's bans, first picks and a player's pool from the store. The app's own functions gave the same counts.
- All 745 series were replayed through the rules engine. It found no false conflict, and in all 1684 games each team's picks matched its roster.
- The tests use made-up feeds and stores: 49 in Python and 258 in TypeScript.

The review log, with the numbers seen each time, is in [JETBRAINS.md](JETBRAINS.md).

## What the numbers cannot tell you

- **What they will pick.** A pool is what a player has played in this data. Scrims, solo queue and other leagues are not in it.
- **How good a champion is for them.** A win rate mixes the player, the team, the opponent and the patch. It is a correlation.
- **How much they like it.** Under hard Fearless a champion can be picked only once in a series, by either team. So a favourite cannot pass one game in three of a full Bo3, however much they want it.
- **How sure to be, exactly.** The interval treats games as independent. Games of one series are not quite: the same teams meet, and earlier picks limit later ones. Read it as a guide, not a guarantee.
- **The role.** Roster order changes too often to be read as a role, so pools are listed per player.
- **The current meta, unless you ask.** With no window set, old patches count as much as new ones.
