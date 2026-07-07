import type { Grapheme } from './phonics'
import { isVowelPhoneme } from './phonemes'
import { lookupPhonemes } from './cmudict'

type PhonemeType = 'V' | 'C'

function typesOf(phonemes: string[]): PhonemeType[] {
  return phonemes.map((p) => (isVowelPhoneme(p) ? 'V' : 'C'))
}

interface AlignUnit {
  graphemeIndices: number[]
  expectedTypes: PhonemeType[]
}

/**
 * Groups graphemes into alignment units. Most graphemes are their own unit (expecting
 * however many phonemes the rule-based guess already assigned - 1 for most graphemes,
 * 2+ for things like "x", "tion", the syllabic "le" ending, or r-colored vowel teams).
 * Two adjacent single-letter graphemes with the same letter and the same guessed
 * phoneme (the two "l"s in "hel-lo") are treated as ONE unit expecting a single
 * phoneme, since a doubled letter is one sound split across a syllable boundary.
 */
function buildAlignUnits(graphemes: Grapheme[]): AlignUnit[] {
  const units: AlignUnit[] = []
  let i = 0
  while (i < graphemes.length) {
    const g = graphemes[i]
    const next = graphemes[i + 1]
    const isDoubledPair =
      !!next &&
      g.text.length === 1 &&
      next.text.length === 1 &&
      g.text.toLowerCase() === next.text.toLowerCase() &&
      g.phonemes.length === 1 &&
      next.phonemes.length === 1 &&
      g.phonemes[0] === next.phonemes[0]

    if (isDoubledPair) {
      units.push({ graphemeIndices: [i, i + 1], expectedTypes: typesOf(g.phonemes) })
      i += 2
    } else {
      units.push({ graphemeIndices: [i], expectedTypes: typesOf(g.phonemes) })
      i += 1
    }
  }
  return units
}

/**
 * Tries to align a CMU Pronouncing Dictionary phoneme sequence onto the word's existing
 * (rule-based) graphemes, in order, matching each alignment unit's expected vowel/consonant
 * shape. On any mismatch or leftover phonemes/units, aborts and leaves the graphemes
 * untouched (safe fallback to the rule-based guess) - it never forces a wrong mapping.
 * Returns true if the dictionary phonemes were applied.
 */
function alignToDictionary(graphemes: Grapheme[], cmuPhonemes: string[]): boolean {
  const units = buildAlignUnits(graphemes)
  const cmuTypes = typesOf(cmuPhonemes)

  let cursor = 0
  const assignments: { graphemeIndices: number[]; phonemes: string[] }[] = []

  for (const unit of units) {
    const count = unit.expectedTypes.length
    if (cursor + count > cmuPhonemes.length) return false
    const slice = cmuPhonemes.slice(cursor, cursor + count)
    const sliceTypes = cmuTypes.slice(cursor, cursor + count)
    if (sliceTypes.join('') !== unit.expectedTypes.join('')) return false
    assignments.push({ graphemeIndices: unit.graphemeIndices, phonemes: slice })
    cursor += count
  }

  if (cursor !== cmuPhonemes.length) return false

  for (const assignment of assignments) {
    for (const idx of assignment.graphemeIndices) {
      graphemes[idx].phonemes = assignment.phonemes
    }
  }
  return true
}

/**
 * Ground-truth layer: if `word` is a real dictionary word and its CMU phonemes align
 * cleanly onto the rule-based graphemes, overwrites them with the real pronunciation.
 * Otherwise leaves the rule-based guess in place. Returns the source actually used.
 */
export async function applyDictionaryPhonemes(word: string, graphemes: Grapheme[]): Promise<'dictionary' | 'rules'> {
  const cmuPhonemes = await lookupPhonemes(word)
  if (!cmuPhonemes) return 'rules'
  return alignToDictionary(graphemes, cmuPhonemes) ? 'dictionary' : 'rules'
}
