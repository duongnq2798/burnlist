import type { Rate } from "../stats/wilson";

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** "banned in 4 of 9 games (44%, 95% interval 19–73%), small sample" — every rate with its count and interval. */
export function formatRate(r: Rate, verb: string): string {
  if (r.total === 0 || r.share === null) return "no games";
  const games = r.total === 1 ? "game" : "games";
  const text = `${verb} ${r.count} of ${r.total} ${games} (${pct(r.share)}, 95% interval ${Math.round(r.low * 100)}–${pct(r.high)})`;
  return r.small ? `${text}, small sample` : text;
}

/** Compact "4/9" for tables, with the full sentence in a title attribute. */
export function formatShare(r: Rate): string {
  return r.total === 0 ? "–" : `${r.count}/${r.total}`;
}
