import { describe, expect, it } from "vitest";
import { rate } from "../stats/wilson";
import { formatRate, formatShare } from "./format";

describe("formatRate", () => {
  it("states count, total, share and interval, and labels small samples", () => {
    expect(formatRate(rate(4, 9), "banned in")).toBe("banned in 4 of 9 games (44%, 95% interval 19–73%), small sample");
  });

  it("drops the label from 10 games", () => {
    expect(formatRate(rate(5, 10), "won")).toBe("won 5 of 10 games (50%, 95% interval 24–76%)");
  });

  it("says no games for an empty total", () => {
    expect(formatRate(rate(0, 0), "banned in")).toBe("no games");
  });

  it("uses the singular for one game", () => {
    expect(formatRate(rate(1, 1), "won")).toBe("won 1 of 1 game (100%, 95% interval 21–100%), small sample");
  });
});

describe("formatShare", () => {
  it("is a short share with its count", () => {
    expect(formatShare(rate(4, 9))).toBe("4/9");
    expect(formatShare(rate(0, 0))).toBe("–");
  });
});
