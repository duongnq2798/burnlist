import { championKey } from "../rules/key";
import type { Store } from "./store";

export { championKey };

/** Public champion names, written by hand so the board works without data, and checked against the names in
 * a local store build (spelling matched; Locke and Zaahen were added). Names found in a local store are merged
 * in at runtime, so a champion missing here still appears. */
export const BUNDLED_CHAMPIONS: readonly string[] = [
  "Aatrox", "Ahri", "Akali", "Akshan", "Alistar", "Ambessa", "Amumu", "Anivia", "Annie", "Aphelios", "Ashe",
  "Aurelion Sol", "Aurora", "Azir", "Bard", "Bel'Veth", "Blitzcrank", "Brand", "Braum", "Briar", "Caitlyn",
  "Camille", "Cassiopeia", "Cho'Gath", "Corki", "Darius", "Diana", "Dr. Mundo", "Draven", "Ekko", "Elise",
  "Evelynn", "Ezreal", "Fiddlesticks", "Fiora", "Fizz", "Galio", "Gangplank", "Garen", "Gnar", "Gragas", "Graves",
  "Gwen", "Hecarim", "Heimerdinger", "Hwei", "Illaoi", "Irelia", "Ivern", "Janna", "Jarvan IV", "Jax", "Jayce",
  "Jhin", "Jinx", "K'Sante", "Kai'Sa", "Kalista", "Karma", "Karthus", "Kassadin", "Katarina", "Kayle", "Kayn",
  "Kennen", "Kha'Zix", "Kindred", "Kled", "Kog'Maw", "LeBlanc", "Lee Sin", "Leona", "Lillia", "Lissandra", "Locke", "Lucian",
  "Lulu", "Lux", "Malphite", "Malzahar", "Maokai", "Master Yi", "Mel", "Milio", "Miss Fortune", "Mordekaiser",
  "Morgana", "Naafiri", "Nami", "Nasus", "Nautilus", "Neeko", "Nidalee", "Nilah", "Nocturne", "Nunu & Willump",
  "Olaf", "Orianna", "Ornn", "Pantheon", "Poppy", "Pyke", "Qiyana", "Quinn", "Rakan", "Rammus", "Rek'Sai", "Rell",
  "Renata Glasc", "Renekton", "Rengar", "Riven", "Rumble", "Ryze", "Samira", "Sejuani", "Senna", "Seraphine",
  "Sett", "Shaco", "Shen", "Shyvana", "Singed", "Sion", "Sivir", "Skarner", "Smolder", "Sona", "Soraka", "Swain",
  "Sylas", "Syndra", "Tahm Kench", "Taliyah", "Talon", "Taric", "Teemo", "Thresh", "Tristana", "Trundle",
  "Tryndamere", "Twisted Fate", "Twitch", "Udyr", "Urgot", "Varus", "Vayne", "Veigar", "Vel'Koz", "Vex", "Vi",
  "Viego", "Viktor", "Vladimir", "Volibear", "Warwick", "Wukong", "Xayah", "Xerath", "Xin Zhao", "Yasuo", "Yone",
  "Yorick", "Yunara", "Yuumi", "Zaahen", "Zac", "Zed", "Zeri", "Ziggs", "Zilean", "Zoe", "Zyra",
];

/** Every champion name known: the bundled list plus names in the store, one per key, store spelling first. */
export function championList(store: Store | null): string[] {
  const byKey = new Map<string, string>();
  if (store) {
    for (const g of store.games) {
      for (const a of g.draft) if (a.champion) byKey.set(championKey(a.champion), a.champion);
    }
  }
  for (const name of BUNDLED_CHAMPIONS) {
    const key = championKey(name);
    if (!byKey.has(key)) byKey.set(key, name);
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}

/** Up to `limit` (8) champions for a typed query: key prefix matches first, then key substring matches. */
export function searchChampions(list: string[], query: string, exclude: Set<string>, limit = 8): string[] {
  const q = championKey(query);
  if (!q) return [];
  const prefix: string[] = [];
  const inner: string[] = [];
  for (const name of list) {
    const key = championKey(name);
    if (exclude.has(key)) continue;
    if (key.startsWith(q)) prefix.push(name);
    else if (key.includes(q)) inner.push(name);
  }
  return [...prefix, ...inner].slice(0, limit);
}
