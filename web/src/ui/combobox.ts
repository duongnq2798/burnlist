// The ARIA combobox pattern with a listbox popup, shared by the board's champion boxes and the draft entry search.

/** The id of option `index` in the listbox `listId`. */
export function optionId(listId: string, index: number): string {
  return `${listId}-option-${index}`;
}

/** The search input's attributes, for a listbox `listId` showing `count` options with the one at `active` marked:
 * expanded only while there are options, and pointing at the marked option (none when the list is empty). */
export function comboboxAria(listId: string, count: number, active: number) {
  return {
    role: "combobox" as const,
    "aria-autocomplete": "list" as const,
    "aria-controls": listId,
    "aria-expanded": count > 0,
    "aria-activedescendant": count > 0 && active >= 0 && active < count ? optionId(listId, active) : undefined,
  };
}
