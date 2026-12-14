import { useId, useState } from "react";
import { championKey } from "../data/champions";
import type { Burn } from "../rules/types";
import { comboboxAria, optionId } from "./combobox";
import { planSuggestions } from "./suggest";

interface Props {
  value: string | null;
  onChange: (champion: string | null) => void;
  champions: string[];
  /** Keys that may not be chosen here (already used). */
  exclude?: Set<string>;
  /** Burned champions: offered after the free ones with the reason, and shown struck through when chosen (the
   *  board then shows the conflict). */
  burned?: Map<string, Burn>;
  placeholder?: string;
  label: string;
  nameOf?: (team: string) => string;
}

/** One champion slot: type to search, Enter or click to choose. Text not chosen is cleared by Escape or on leaving
 * the box, so the box never shows a champion the plan does not hold. */
export function ChampionPicker({ value, onChange, champions, exclude, burned, placeholder, label, nameOf = (t) => t }: Props) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  if (value) {
    const burn = burned?.get(championKey(value));
    return (
      <span className={burn ? "champ chosen burned" : "champ chosen"} title={burn ? `${value} was picked by ${nameOf(burn.team)} in game ${burn.gameNumber}` : undefined}>
        <span className="champ-name">{value}</span>
        <button type="button" className="champ-clear" aria-label={`Clear ${label}`} onClick={() => onChange(null)}>×</button>
      </span>
    );
  }
  const hits = planSuggestions(champions, query, exclude ?? new Set(), burned, nameOf);
  const choose = (c: string | undefined) => {
    if (!c) return;
    onChange(c);
    setQuery("");
    setActive(0);
  };
  return (
    <span className="champ picker">
      <input
        aria-label={label}
        placeholder={placeholder}
        value={query}
        autoComplete="off"
        {...comboboxAria(listId, hits.length, active)}
        onChange={(e) => { setQuery(e.target.value); setActive(0); }}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); choose(hits[active]?.champion); }
          else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === "Escape") setQuery("");
        }}
        onBlur={() => { setQuery(""); setActive(0); }}
      />
      <ul className="suggestions" id={listId} role="listbox" aria-label={`Suggestions for ${label}`} hidden={hits.length === 0}>
          {hits.map(({ champion, note }, i) => (
            <li key={champion} id={optionId(listId, i)} role="option" aria-selected={i === active}
                className={[i === active ? "active" : "", note ? "burned" : ""].join(" ").trim() || undefined}
                onMouseDown={(e) => { e.preventDefault(); choose(champion); }}>
              {note ? <><s>{champion}</s> <span className="burn-note">{note}</span></> : champion}
            </li>
          ))}
      </ul>
    </span>
  );
}

interface ChipProps {
  values: string[];
  onChange: (values: string[]) => void;
  champions: string[];
  burned?: Map<string, Burn>;
  max?: number;
  label: string;
  nameOf?: (team: string) => string;
}

/** A short list of champions (bans, backups, expected picks). */
export function ChampionChips({ values, onChange, champions, burned, max = 5, label, nameOf }: ChipProps) {
  const used = new Set(values.map(championKey));
  return (
    <span className="chips">
      {values.map((v, i) => (
        <ChampionPicker key={`${v}-${i}`} value={v} label={`${label} ${i + 1}`} champions={champions} burned={burned} nameOf={nameOf}
          onChange={(c) => onChange(c ? values.map((x, j) => (j === i ? c : x)) : values.filter((_, j) => j !== i))} />
      ))}
      {values.length < max && (
        <ChampionPicker value={null} label={`Add ${label}`} placeholder="+ add" champions={champions} exclude={used}
          burned={burned} nameOf={nameOf} onChange={(c) => c && onChange([...values, c])} />
      )}
    </span>
  );
}
