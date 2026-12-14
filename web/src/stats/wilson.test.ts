import { describe, expect, it } from "vitest";
import { rate, wilson } from "./wilson";

describe("wilson", () => {
  it("matches the 95% interval for 5 of 10", () => {
    const { low, high } = wilson(5, 10);
    expect(low).toBeCloseTo(0.2366, 4);
    expect(high).toBeCloseTo(0.7634, 4);
  });

  it("stays inside 0 and 1 at the edges", () => {
    expect(wilson(0, 4).low).toBe(0);
    expect(wilson(4, 4).high).toBeCloseTo(1, 10);
    expect(wilson(4, 4).high).toBeLessThanOrEqual(1);
  });

  it("is zero for no games", () => {
    expect(wilson(0, 0)).toEqual({ low: 0, high: 0 });
  });
});

describe("rate", () => {
  it("labels small samples", () => {
    expect(rate(3, 7).small).toBe(true);
    expect(rate(3, 10).small).toBe(false);
  });

  it("has no share for no games", () => {
    expect(rate(0, 0)).toEqual({ count: 0, total: 0, share: null, low: 0, high: 0, small: true });
  });

  it("carries count, total and share", () => {
    expect(rate(4, 9)).toMatchObject({ count: 4, total: 9, share: 4 / 9 });
  });
});
