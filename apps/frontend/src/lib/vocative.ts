import { vocative } from "czech-vocative"

// Women's names the library takes for men's ("Isabeli").
const UNCHANGED = new Set(["isabel", "rachel", "ráchel"])

/** Czech 5th case for greeting someone by first name: "Lenka" → "Lenko". */
export function czechVocative(name: string): string {
  // Only words are names: the library would also "decline" digits, or turn "" into "e".
  if (!/^\p{L}+(-\p{L}+)*$/u.test(name) || UNCHANGED.has(name.toLowerCase())) return name
  return vocative(name)
}
