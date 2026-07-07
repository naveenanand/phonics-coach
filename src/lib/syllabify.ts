export interface Syllable {
  text: string
  start: number
  end: number
  /** True when this syllable ends in a "magic e" (bike, hope) that makes the preceding vowel long. */
  hasSilentE?: boolean
}

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u'])

const VOWEL_TEAMS = new Set([
  'ai', 'ay', 'ea', 'ee', 'ei', 'ey', 'ie', 'oa', 'oe', 'oo', 'ou', 'ow',
  'oi', 'oy', 'au', 'aw', 'ue', 'ui', 'eu', 'ew', 'uy',
])

const UNSPLITTABLE_PAIRS = new Set([
  'ch', 'sh', 'th', 'ph', 'wh', 'ck', 'ng', 'gh', 'qu',
  'bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr', 'pl', 'pr',
  'sc', 'sk', 'sl', 'sm', 'sn', 'sp', 'st', 'sw', 'tr', 'tw',
])

const UNSPLITTABLE_TRIPLES = new Set(['spl', 'spr', 'str', 'scr', 'shr', 'thr'])

function isVowel(word: string, i: number): boolean {
  const ch = word[i]?.toLowerCase()
  if (!ch) return false
  if (VOWELS.has(ch)) return true
  return ch === 'y' && i !== 0
}

interface VowelGroup {
  start: number
  end: number
}

function findVowelGroups(word: string): VowelGroup[] {
  const groups: VowelGroup[] = []
  let i = 0
  const n = word.length
  while (i < n) {
    if (!isVowel(word, i)) {
      i++
      continue
    }
    let j = i + 1
    while (j < n && isVowel(word, j)) {
      const pair = word.slice(j - 1, j + 1).toLowerCase()
      if (VOWEL_TEAMS.has(pair)) j++
      else break
    }
    groups.push({ start: i, end: j })
    i = j
  }
  return groups
}

/**
 * Rule-based English syllabifier: no dictionary lookup, so it works on any
 * English-looking word at the cost of occasionally missing truly irregular spellings.
 */
export function syllabify(rawWord: string): Syllable[] {
  const word = rawWord.trim()
  if (word.length === 0) return []
  if (word.length <= 2) return [{ text: word, start: 0, end: word.length }]

  const lower = word.toLowerCase()
  let core = word
  let tailSyllable: string | null = null
  let tailStart = -1

  // Common "-tion"/"-sion" suffix: nation, pronunciation, decision -> one syllable, not split by hiatus rules
  if (word.length > 4 && /(tion|sion)$/i.test(word)) {
    tailStart = word.length - 4
    tailSyllable = word.slice(tailStart)
    core = word.slice(0, tailStart)
  } else if (/le$/i.test(word)) {
    // "Consonant + le" ending: apple, table, little -> ...ple / ...ble / ...tle
    const before = lower[lower.length - 3]
    if (before && !VOWELS.has(before) && before !== 'y') {
      tailStart = word.length - 3
      tailSyllable = word.slice(tailStart)
      core = word.slice(0, tailStart)
    }
  }

  // Trailing silent e: bike, have, create (only when another vowel exists earlier)
  let silentE = ''
  if (tailSyllable === null && /e$/i.test(core) && core.length > 2) {
    const before = lower[core.length - 2]
    if (before && !VOWELS.has(before) && before !== 'y') {
      const withoutE = core.slice(0, -1)
      if (findVowelGroups(withoutE).length > 0) {
        silentE = core[core.length - 1]
        core = withoutE
      }
    }
  }

  const groups = findVowelGroups(core)
  const syllables: Syllable[] = []

  if (groups.length === 0) {
    syllables.push({ text: core, start: 0, end: core.length })
  } else {
    let prevEnd = 0
    for (let g = 0; g < groups.length; g++) {
      const group = groups[g]
      if (g === groups.length - 1) {
        syllables.push({ text: core.slice(prevEnd), start: prevEnd, end: core.length })
        break
      }
      const next = groups[g + 1]
      const gapStart = group.end
      const gapEnd = next.start
      const gapLen = gapEnd - gapStart
      let splitAt: number

      if (gapLen === 0) {
        splitAt = gapStart
      } else if (gapLen === 1) {
        splitAt = gapStart
      } else if (gapLen === 2) {
        const pair = core.slice(gapStart, gapEnd).toLowerCase()
        splitAt = UNSPLITTABLE_PAIRS.has(pair) ? gapStart : gapStart + 1
      } else if (gapLen === 3) {
        const triple = core.slice(gapStart, gapEnd).toLowerCase()
        const lastTwo = triple.slice(1)
        if (UNSPLITTABLE_TRIPLES.has(triple)) splitAt = gapStart
        else if (UNSPLITTABLE_PAIRS.has(lastTwo)) splitAt = gapStart + 1
        else splitAt = gapStart + 1
      } else {
        splitAt = gapStart + 1
      }

      syllables.push({ text: core.slice(prevEnd, splitAt), start: prevEnd, end: splitAt })
      prevEnd = splitAt
    }
  }

  if (tailSyllable) {
    syllables.push({ text: tailSyllable, start: tailStart, end: word.length })
  } else if (silentE) {
    const last = syllables[syllables.length - 1]
    last.text += silentE
    last.end += 1
    last.hasSilentE = true
  }

  return syllables
}
