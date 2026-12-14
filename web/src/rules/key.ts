/** The identity of a champion: its name, lowercased, letters and digits only ("K'Sante" -> "ksante"). */
export function championKey(name: string): string {
  return name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}
