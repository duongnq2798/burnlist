// The games "Clear game" took out while the notice still offers them back (app state only, not saved).
import type { PlayedGame } from "../rules/types";
import { clearedNotice } from "./format";

/** `list` with `game` added, in game order. A game cleared again (a new draft entered after an earlier clear) replaces
 * its earlier entry: that one could no longer be brought back anyway. */
export function addCleared(list: PlayedGame[], game: PlayedGame): PlayedGame[] {
  return [...list.filter((g) => g.number !== game.number), game].sort((a, b) => a.number - b.number);
}

/** `list` without game `n`, once it is brought back. */
export function removeCleared(list: PlayedGame[], n: number): PlayedGame[] {
  return list.filter((g) => g.number !== n);
}

const andList = (ns: number[]) => (ns.length === 1 ? `${ns[0]}` : `${ns.slice(0, -1).join(", ")} and ${ns[ns.length - 1]}`);

/** The notice while games are cleared: which were cleared, and a button for each that can still be brought back
 * ("Undo" when there is one, "Bring back game N" for several). A game with a new draft entered since is named with
 * clearedNotice's line and offered no button. `restored`: the game just brought back, said first. */
export function clearedListNotice(list: PlayedGame[], playedNumbers: number[], restored: number | null): {
  text: string;
  undo: { gameNumber: number; label: string }[];
} {
  const open = list.filter((g) => !playedNumbers.includes(g.number)).map((g) => g.number);
  const closed = list.filter((g) => playedNumbers.includes(g.number)).map((g) => g.number);
  const parts = [
    restored !== null ? `Game ${restored}'s draft is back.` : null,
    open.length === 1 ? `Game ${open[0]}'s draft was cleared.` : open.length > 1 ? `The drafts of games ${andList(open)} were cleared.` : null,
    ...closed.map((n) => clearedNotice(n, true).text),
  ];
  return {
    text: parts.filter(Boolean).join(" "),
    undo: open.map((n) => ({ gameNumber: n, label: open.length === 1 ? "Undo" : `Bring back game ${n}` })),
  };
}
