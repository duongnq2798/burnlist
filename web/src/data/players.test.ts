// Matching a typed lineup entry to a store player (players.ts), over the synthetic fixture store only.
import { describe, expect, it } from "vitest";
import { fixtureStore } from "../stats/fixture";
import { playerIndex, resolvePlayer } from "./players";
import type { Store } from "./store";

/** The fixture with made-up display names shared by two players. P-A1's latest game is for Charlie, P-B2's for
 * Bravo; P-C2 also plays for Charlie, so "Charlie Mid" cannot be told apart by team. */
const shared: Store = {
  ...fixtureStore,
  players: { ...fixtureStore.players, "P-B2": "Alpha Top", "P-C2": "Charlie Mid", "P-C3": "Charlie Mid" },
};

describe("resolvePlayer", () => {
  it("returns the id for an exact display name", () => {
    expect(resolvePlayer(fixtureStore, "Bravo Top")).toBe("P-B1");
  });

  it("ignores case and surrounding spaces", () => {
    expect(resolvePlayer(fixtureStore, "  bravo TOP ")).toBe("P-B1");
  });

  it("accepts a player id, in any case", () => {
    expect(resolvePlayer(fixtureStore, "P-C4")).toBe("P-C4");
    expect(resolvePlayer(fixtureStore, " p-c4")).toBe("P-C4");
  });

  it("keeps the typed text when a name is shared, and resolves each suggestion to its own id", () => {
    expect(resolvePlayer(shared, "Alpha Top")).toBe("Alpha Top");
    const idx = playerIndex(shared);
    const a1 = idx.suggestions.find((s) => s.id === "P-A1")!;
    const b2 = idx.suggestions.find((s) => s.id === "P-B2")!;
    expect(a1.label).toBe("Alpha Top (Team Charlie)");
    expect(b2.label).toBe("Alpha Top (Team Bravo)");
    expect(resolvePlayer(shared, a1.label)).toBe("P-A1");
    expect(resolvePlayer(shared, b2.label.toLowerCase())).toBe("P-B2");
    expect(idx.sharedName("alpha top")).toBe(true);
  });

  it("adds the id when the same name and latest team do not tell two players apart", () => {
    const idx = playerIndex(shared);
    expect(idx.suggestions.find((s) => s.id === "P-C2")!.label).toBe("Charlie Mid (Team Charlie, P-C2)");
    expect(resolvePlayer(shared, "Charlie Mid (Team Charlie, P-C3)")).toBe("P-C3");
  });

  it("returns the typed text, trimmed, for a name the store does not know", () => {
    expect(resolvePlayer(fixtureStore, " New Signing ")).toBe("New Signing");
    expect(playerIndex(fixtureStore).known("New Signing")).toBe(false);
    expect(playerIndex(fixtureStore).known("P-B1")).toBe(true);
  });
});

describe("playerIndex", () => {
  it("suggests every player in the rosters once, with distinct labels", () => {
    const idx = playerIndex(shared);
    const ids = new Set(shared.games.flatMap((g) => Object.values(g.rosters).flat().map((e) => e.player)));
    expect(idx.suggestions.map((s) => s.id).sort()).toEqual([...ids].sort());
    expect(new Set(idx.suggestions.map((s) => s.label)).size).toBe(idx.suggestions.length);
  });

  it("shows an id as its label and typed text as itself", () => {
    const idx = playerIndex(fixtureStore);
    expect(idx.display("P-B1")).toBe("Bravo Top (Team Bravo)");
    expect(idx.display("P-A2")).toBe("P-A2 (Team Alpha)");
    expect(idx.display("New Signing")).toBe("New Signing");
  });
});
