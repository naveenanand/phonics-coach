import type { Syllable } from './syllabify'

export interface Grapheme {
  text: string
  start: number
  end: number
  syllableIndex: number
  /** Canonical ARPAbet phoneme(s) this grapheme makes (stress digit kept on vowels). */
  phonemes: string[]
}

// Ordered longest-first so greedy matching prefers the longer letter-team.
const GRAPHEME_PATTERNS = [
  // 4-letter
  'ough', 'augh', 'eigh', 'tion', 'sion',
  // 3-letter
  'igh', 'tch', 'dge', 'sch', 'air', 'are', 'ear', 'ere', 'ore', 'oar', 'oor', 'ire', 'ure',
  // 2-letter consonant digraphs & silent-letter clusters
  'ch', 'sh', 'th', 'wh', 'ph', 'ck', 'ng', 'qu', 'gh', 'kn', 'wr', 'mb', 'gn',
  // 2-letter vowel teams
  'oa', 'ai', 'ay', 'ee', 'ea', 'ie', 'oo', 'ou', 'ow', 'oi', 'oy', 'au', 'aw', 'ue', 'ui', 'ew', 'ey', 'ei',
  // r-controlled vowels
  'ar', 'er', 'ir', 'or', 'ur',
  // doubled consonants (one sound, two letters) - rarely matches since syllable
  // boundaries usually split these (hel-lo), but kept for the cases that don't.
  'll', 'ss', 'ff', 'zz', 'pp', 'tt', 'nn', 'mm', 'bb', 'dd', 'gg', 'rr', 'cc',
]

function syllableIndexAt(syllables: Syllable[], pos: number): number {
  return syllables.findIndex((s) => pos >= s.start && pos < s.end)
}

// Single-letter consonants with an unambiguous ARPAbet phoneme. "c", "g", "q", "x" are
// context-dependent/multi-phoneme and handled separately below.
const CONSONANT_PHONEMES: Record<string, string> = {
  b: 'B', d: 'D', f: 'F', h: 'HH', j: 'JH', k: 'K', l: 'L', m: 'M', n: 'N',
  p: 'P', q: 'K', r: 'R', s: 'S', t: 'T', v: 'V', w: 'W', z: 'Z',
}

// Stress digit defaults to "1" (stressed/citation form) since our rule-based guesser
// has no real stress information - see phonemes.ts for why AH0 vs AH1 matters.
const SHORT_VOWEL_PHONEMES: Record<string, string> = { a: 'AE1', e: 'EH1', i: 'IH1', o: 'AA1', u: 'AH1' }
const LONG_VOWEL_PHONEMES: Record<string, string> = { a: 'EY1', e: 'IY1', i: 'AY1', o: 'OW1', u: 'UW1' }

// "c"/"g" are soft (s/j) before e, i, y (city, cent, cycle; gem, giant, gym) and hard otherwise
// (cat, cot; got, gum) - a standard phonics rule, with common hard-g exceptions listed below.
const HARD_G_EXCEPTIONS = new Set([
  'get', 'give', 'girl', 'gift', 'gear', 'tiger', 'eager', 'anger', 'finger', 'hunger',
  'linger', 'longer', 'stronger', 'together', 'forget', 'begin', 'forgive', 'forgot',
  'again', 'giggle', 'target', 'gecko',
])

// Multi-letter team phonemes. English spelling is irregular, so these are the most common
// pronunciation for each team (e.g. "ea" defaults to the "eat" sound, not the "bread" sound).
// Some teams are genuinely two phonemes (sch="S K", r-colored vowels like "or"="AO R").
const TEAM_PHONEMES: Record<string, string[]> = {
  ch: ['CH'], sh: ['SH'], th: ['TH'], wh: ['W'], ph: ['F'], ck: ['K'], ng: ['NG'], gh: ['G'],
  kn: ['N'], wr: ['R'], mb: ['M'], gn: ['N'], qu: ['K', 'W'], sch: ['S', 'K'],
  oa: ['OW1'], ai: ['EY1'], ay: ['EY1'], ee: ['IY1'], ea: ['IY1'], ie: ['AY1'], oo: ['UW1'],
  ou: ['AW1'], oi: ['OY1'], oy: ['OY1'], au: ['AO1'], aw: ['AO1'], ue: ['UW1'], ui: ['UW1'], ew: ['UW1'],
  ey: ['EY1'],
  ar: ['AA1', 'R'], er: ['ER1'], ir: ['ER1'], or: ['AO1', 'R'], ur: ['ER1'],
  tion: ['SH', 'AH0', 'N'], sion: ['SH', 'AH0', 'N'],
  igh: ['AY1'], tch: ['CH'], dge: ['JH'],
  air: ['EH1', 'R'], are: ['EH1', 'R'], ear: ['IH1', 'R'], ere: ['IH1', 'R'],
  ore: ['AO1', 'R'], oar: ['AO1', 'R'], oor: ['AO1', 'R'], ire: ['AY1', 'R'], ure: ['ER1'],
  ough: ['OW1'], augh: ['AO1'], eigh: ['EY1'],
  ll: ['L'], ss: ['S'], ff: ['F'], zz: ['Z'], pp: ['P'], tt: ['T'], nn: ['N'], mm: ['M'],
  bb: ['B'], dd: ['D'], gg: ['G'], rr: ['R'], cc: ['K'],
}

/**
 * Fills in `phonemes` for every grapheme: consonants/teams use a fixed ARPAbet mapping,
 * while single vowel letters and "y" depend on syllable position (long vs. short, open
 * syllable, magic-e, word-final) - the same rules as before, re-expressed in ARPAbet.
 */
function resolvePhonemes(graphemes: Grapheme[], syllables: Syllable[], word: string): void {
  const totalSyllables = syllables.length
  const isMagicEException = MAGIC_E_EXCEPTIONS.has(word.toLowerCase())

  graphemes.forEach((g, idx) => {
    const text = g.text.toLowerCase()
    const isLastGraphemeOfWord = idx === graphemes.length - 1

    if (text.length === 1) {
      if (text === 'c' || text === 'g') {
        const next = word[g.end]?.toLowerCase()
        const isSoftContext = next === 'e' || next === 'i' || next === 'y'
        if (text === 'c') {
          g.phonemes = [isSoftContext ? 'S' : 'K']
        } else {
          const isException = HARD_G_EXCEPTIONS.has(word.toLowerCase())
          g.phonemes = [isSoftContext && !isException ? 'JH' : 'G']
        }
        return
      }
      if (text === 'x') {
        g.phonemes = ['K', 'S']
        return
      }
      if (CONSONANT_PHONEMES[text]) {
        g.phonemes = [CONSONANT_PHONEMES[text]]
        return
      }
      if (SHORT_VOWEL_PHONEMES[text]) {
        const syllable = g.syllableIndex >= 0 ? syllables[g.syllableIndex] : undefined
        const isOpenSyllable = !!syllable && g.end === syllable.end

        // Magic e can show up two ways: merged onto a single consonant right after this
        // vowel ("bike" -> "ke"), or - when a digraph/team sits in between - left as its
        // own trailing chip ("change" -> ch/a/ng/e, the "e" never merges into "ng"). Check
        // both: does the very next grapheme end the syllable, or does the syllable's last
        // grapheme (walking past any consonants) turn out to be a lone silent e.
        const nextInSyllable = graphemes[idx + 1]
        const nextEndsSyllable =
          !!syllable && !!nextInSyllable && nextInSyllable.syllableIndex === g.syllableIndex &&
          nextInSyllable.end === syllable.end

        let lastInSyllable = g
        for (let j = idx + 1; j < graphemes.length; j++) {
          if (graphemes[j].syllableIndex !== g.syllableIndex) break
          lastInSyllable = graphemes[j]
        }
        const lastIsLoneSilentE =
          !!syllable &&
          lastInSyllable !== g &&
          lastInSyllable.text.toLowerCase() === 'e' &&
          lastInSyllable.end - lastInSyllable.start === 1 &&
          lastInSyllable.end === syllable.end

        const isMagicE = !isMagicEException && !!syllable?.hasSilentE && (nextEndsSyllable || lastIsLoneSilentE)
        g.phonemes = [isOpenSyllable || isMagicE ? LONG_VOWEL_PHONEMES[text] : SHORT_VOWEL_PHONEMES[text]]
        return
      }
      if (text === 'y') {
        if (g.start === 0) {
          g.phonemes = ['Y']
          return
        }
        const syllable = g.syllableIndex >= 0 ? syllables[g.syllableIndex] : undefined
        const isOpenInSyllable = !!syllable && g.end === syllable.end
        if (!isOpenInSyllable) {
          g.phonemes = ['IH1'] // closed within its syllable: gym, myth, system
        } else if (isLastGraphemeOfWord && totalSyllables > 1) {
          g.phonemes = ['IY1'] // open, ends a multisyllable word: happy, city
        } else {
          g.phonemes = ['AY1'] // monosyllable-final (fly) or open but not word-final (cycle)
        }
        return
      }
    }

    // A single consonant + merged silent e (bike -> "ke", have -> "ve"): the e is silent,
    // so speak just the consonant. "ce"/"ge" are (almost) always soft here. "le" (apple,
    // table) is the syllabic-consonant exception: phonetically vowel-then-L, reversed
    // from letter order.
    if (text.length === 2 && text.endsWith('e') && !SHORT_VOWEL_PHONEMES[text[0]]) {
      if (text === 'ce') g.phonemes = ['S']
      else if (text === 'ge') g.phonemes = ['JH']
      else if (text === 'le') g.phonemes = ['AH0', 'L']
      else g.phonemes = [CONSONANT_PHONEMES[text[0]] ?? 'K']
      return
    }

    if (text === 'ow') {
      g.phonemes = [isLastGraphemeOfWord ? 'OW1' : 'AW1']
      return
    }

    // "i before e except after c": receive/ceiling say "ee"; eight/neighbor say "ay".
    if (text === 'ei') {
      const prev = word[g.start - 1]?.toLowerCase()
      g.phonemes = [prev === 'c' ? 'IY1' : 'EY1']
      return
    }

    g.phonemes = TEAM_PHONEMES[text] ?? []
  })
}

/**
 * Greedy longest-match grapheme (letter-team) segmenter, constrained so a
 * multi-letter match never crosses a syllable boundary from `syllabify`.
 */
export function segmentGraphemes(word: string, syllables: Syllable[]): Grapheme[] {
  const graphemes: Grapheme[] = []
  const lower = word.toLowerCase()
  const n = word.length
  let i = 0

  while (i < n) {
    const currentSyllableIdx = syllableIndexAt(syllables, i)
    const syllableEnd = currentSyllableIdx >= 0 ? syllables[currentSyllableIdx].end : n

    let matched: string | null = null
    for (const pattern of GRAPHEME_PATTERNS) {
      const len = pattern.length
      if (i + len <= syllableEnd && lower.slice(i, i + len) === pattern) {
        matched = pattern
        break
      }
    }

    const len = matched ? matched.length : 1
    graphemes.push({
      text: word.slice(i, i + len),
      start: i,
      end: i + len,
      syllableIndex: currentSyllableIdx,
      phonemes: [],
    })
    i += len
  }

  mergeSilentTrailingE(graphemes, word)
  resolvePhonemes(graphemes, syllables, word)

  return graphemes
}

export interface PlaybackGroup {
  phonemes: string[]
  graphemeIndices: number[]
}

/**
 * Collapses consecutive graphemes that share the same phonemes (e.g. the two "l"s in
 * "hel-lo", split across a syllable boundary but pronounced as one /l/) into a single
 * spoken unit, so playback doesn't say the sound twice in a row.
 */
export function buildPlaybackGroups(graphemes: Grapheme[]): PlaybackGroup[] {
  const groups: PlaybackGroup[] = []
  graphemes.forEach((g, idx) => {
    const key = g.phonemes.join(' ')
    const lastGroup = groups[groups.length - 1]
    if (lastGroup && lastGroup.phonemes.join(' ') === key) {
      lastGroup.graphemeIndices.push(idx)
    } else {
      groups.push({ phonemes: g.phonemes, graphemeIndices: [idx] })
    }
  })
  return groups
}

// Common irregular words where a magic e does NOT lengthen the preceding vowel.
const MAGIC_E_EXCEPTIONS = new Set([
  'have', 'give', 'live', 'love', 'some', 'come', 'done', 'gone', 'none',
  'above', 'glove', 'dove', 'shove', 'once',
])

function mergeSilentTrailingE(graphemes: Grapheme[], word: string): void {
  if (graphemes.length <= 1) return
  const last = graphemes[graphemes.length - 1]
  const prev = graphemes[graphemes.length - 2]
  const isLoneTrailingE = last.text.toLowerCase() === 'e' && last.end - last.start === 1
  if (!isLoneTrailingE) return
  // Only fuse onto a single consonant letter (bike -> "ke", dance -> "ce"). If the
  // previous grapheme is already a multi-letter team (ng, ch, air, sch...), merging would
  // create a chip like "nge"/"che"/"aire" that isn't in any sound table and plays nothing
  // ("change", "apache", "belaire" et al). Leave the "e" as its own silent, soundless chip.
  if (prev.text.length !== 1) return
  const prevEndsInConsonant = /[^aeiouy]$/i.test(prev.text)
  if (!prevEndsInConsonant) return
  const beforeLast2 = word.slice(0, Math.max(0, word.length - 2))
  const hasEarlierVowel = /[aeiouy]/i.test(beforeLast2)
  if (!hasEarlierVowel) return

  prev.text += last.text
  prev.end = last.end
  graphemes.pop()
}
