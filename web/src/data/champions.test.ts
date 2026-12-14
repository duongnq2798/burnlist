import { describe, expect, it } from "vitest";
import { fixtureStore } from "../stats/fixture";
import { BUNDLED_CHAMPIONS, championKey, championList, searchChampions } from "./champions";

describe("championKey", () => {
  it("keeps letters and digits only, lowercased", () => {
    expect(championKey("K'Sante")).toBe("ksante");
    expect(championKey("Nunu & Willump")).toBe("nunuwillump");
    expect(championKey("Dr. Mundo")).toBe("drmundo");
  });
});

describe("championList", () => {
  it("has no duplicate keys in the bundled list", () => {
    const keys = BUNDLED_CHAMPIONS.map(championKey);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("merges store names with the bundled list by key, store spelling wins", () => {
    const store = structuredClone(fixtureStore);
    store.games[0]!.draft[0]!.champion = "LEBLANC";
    store.games[0]!.draft[1]!.champion = "Brand New Champ";
    const list = championList(store);
    expect(list.filter((c) => championKey(c) === "leblanc")).toEqual(["LEBLANC"]);
    expect(list).toContain("Brand New Champ");
  });

  it("works without a store", () => {
    expect(championList(null).length).toBe(BUNDLED_CHAMPIONS.length);
  });
});

describe("searchChampions", () => {
  const list = championList(null);

  it("puts prefix matches first, ignoring punctuation", () => {
    expect(searchChampions(list, "ks", new Set())[0]).toBe("K'Sante");
    expect(searchChampions(list, "kais", new Set())[0]).toBe("Kai'Sa");
  });

  it("then substring matches, at most 8", () => {
    const hits = searchChampions(list, "a", new Set());
    expect(hits.length).toBe(8);
    expect(searchChampions(list, "sante", new Set())).toEqual(["K'Sante"]);
  });

  it("leaves out excluded champions by key", () => {
    expect(searchChampions(list, "ks", new Set(["ksante"]))).not.toContain("K'Sante");
  });

  it("returns nothing for an empty query", () => {
    expect(searchChampions(list, "  ", new Set())).toEqual([]);
  });
});
