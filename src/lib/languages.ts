export const SUGGESTED_LANGUAGES = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C#',
  'C++',
  'Go',
  'PHP',
  'Ruby',
  'Kotlin',
  'Swift',
  'Rust',
  'SQL',
  'HTML/CSS',
  'React',
  'Node.js',
  'Laravel',
  'Vue',
]

export const MAX_LANGUAGES = 10
const MAX_LENGTH = 30

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Tidies what the user typed: trims, collapses spaces and caps the length. */
export function cleanLanguage(input: string): string {
  return input.trim().replace(/\s+/g, ' ').slice(0, MAX_LENGTH)
}

export type AddResult = { ok: true; list: string[]; name: string } | { ok: false; reason: string }

/**
 * Adds a language to the selection. A name that is already there (any letter case)
 * is not added twice, and the list is capped at MAX_LANGUAGES.
 */
export function addLanguage(list: string[], input: string, known: string[] = SUGGESTED_LANGUAGES): AddResult {
  const name = cleanLanguage(input)
  if (!name) return { ok: false, reason: 'Type a language first.' }
  // Use the spelling we already know, so "javascript" becomes "JavaScript".
  const canonical = known.find((k) => same(k, name)) ?? list.find((l) => same(l, name)) ?? name
  if (list.some((l) => same(l, canonical))) return { ok: false, reason: `${canonical} is already added.` }
  if (list.length >= MAX_LANGUAGES) return { ok: false, reason: `You can pick up to ${MAX_LANGUAGES}.` }
  return { ok: true, list: [...list, canonical], name: canonical }
}

export function removeLanguage(list: string[], name: string): string[] {
  return list.filter((l) => !same(l, name))
}
