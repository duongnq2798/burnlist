import { describe, expect, it } from "vitest";
import { comboboxAria, optionId } from "./combobox";

describe("comboboxAria", () => {
  it("is collapsed with no active descendant when the list is empty", () => {
    expect(comboboxAria("list-1", 0, 0)).toEqual({
      role: "combobox",
      "aria-autocomplete": "list",
      "aria-controls": "list-1",
      "aria-expanded": false,
      "aria-activedescendant": undefined,
    });
  });

  it("names the marked option at the first place", () => {
    const a = comboboxAria("list-1", 3, 0);
    expect(a["aria-expanded"]).toBe(true);
    expect(a["aria-activedescendant"]).toBe(optionId("list-1", 0));
  });

  it("names the marked option at the last place", () => {
    expect(comboboxAria("list-1", 3, 2)["aria-activedescendant"]).toBe(optionId("list-1", 2));
  });

  it("names no option when the mark is outside the list", () => {
    expect(comboboxAria("list-1", 3, 3)["aria-activedescendant"]).toBeUndefined();
    expect(comboboxAria("list-1", 3, -1)["aria-activedescendant"]).toBeUndefined();
  });
});

describe("optionId", () => {
  it("is unique per option and per list", () => {
    const ids = [optionId("list-1", 0), optionId("list-1", 1), optionId("list-2", 0)];
    expect(new Set(ids).size).toBe(3);
  });
});
