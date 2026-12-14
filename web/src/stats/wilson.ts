const Z = 1.96;

/** Wilson score interval at 95% for k successes in n trials. n = 0 gives zeros. */
export function wilson(k: number, n: number): { low: number; high: number } {
  if (n <= 0) return { low: 0, high: 0 };
  const p = k / n;
  const z2 = Z * Z;
  const denom = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / denom;
  const half = (Z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return { low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
}

export interface Rate {
  count: number;
  total: number;
  /** count / total, or null when total is 0. */
  share: number | null;
  low: number;
  high: number;
  /** Fewer than 10 games: shown, but labelled "small sample". */
  small: boolean;
}

export const SMALL_SAMPLE = 10;

export function rate(count: number, total: number): Rate {
  const { low, high } = wilson(count, total);
  return { count, total, share: total > 0 ? count / total : null, low, high, small: total < SMALL_SAMPLE };
}
