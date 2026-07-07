/**
 * Canonical phoneme representation: ARPAbet symbols (the alphabet used by the CMU
 * Pronouncing Dictionary), so dictionary-sourced and rule-guessed sounds share one
 * vocabulary. Vowels keep a stress digit (0/1/2) when known - "AH0" (schwa) and "AH1"
 * (the "cup" vowel) are acoustically different and need different eSpeak mnemonics.
 * Our own rule-based guesser doesn't know real stress, so it defaults to "1".
 */

export const CONSONANT_PHONEMES = new Set([
  'B', 'CH', 'D', 'DH', 'F', 'G', 'HH', 'JH', 'K', 'L', 'M', 'N', 'NG',
  'P', 'R', 'S', 'SH', 'T', 'TH', 'V', 'W', 'Y', 'Z', 'ZH',
])

export const VOWEL_PHONEMES = new Set([
  'AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW',
])

export function stripStress(phoneme: string): string {
  return phoneme.replace(/[0-9]$/, '')
}

export function isVowelPhoneme(phoneme: string): boolean {
  return VOWEL_PHONEMES.has(stripStress(phoneme))
}

export function isConsonantPhoneme(phoneme: string): boolean {
  return CONSONANT_PHONEMES.has(stripStress(phoneme))
}

/**
 * ARPAbet -> eSpeak-NG phoneme mnemonic (its native `[[...]]` bracket-input alphabet,
 * documented at espeak.sourceforge.net/phonemes.html). Used to synthesize a genuinely
 * isolated phoneme - something plain-text TTS cannot do.
 */
const CONSONANT_TO_ESPEAK: Record<string, string> = {
  B: 'b', CH: 'tS', D: 'd', DH: 'D', F: 'f', G: 'g', HH: 'h', JH: 'dZ',
  K: 'k', L: 'l', M: 'm', N: 'n', NG: 'N', P: 'p', R: 'r', S: 's',
  SH: 'S', T: 't', TH: 'T', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'Z',
}

const VOWEL_TO_ESPEAK: Record<string, string> = {
  AA: '0', AE: 'a', AO: 'O:', AW: 'aU', AY: 'aI', EH: 'E', ER: '3:',
  EY: 'eI', IH: 'I', IY: 'i:', OW: 'oU', OY: 'OI', UH: 'U', UW: 'u:',
}

export function phonemeToEspeak(phoneme: string): string {
  const base = stripStress(phoneme)
  if (base === 'AH') {
    return phoneme.endsWith('0') ? '@' : 'V'
  }
  return CONSONANT_TO_ESPEAK[base] ?? VOWEL_TO_ESPEAK[base] ?? ''
}

/**
 * ARPAbet -> plain-text respelling for the Web Speech API, used only if the eSpeak-NG
 * WASM engine fails to load. Same "closest text a browser voice will read correctly"
 * approach as the original approximation, just keyed by phoneme instead of spelling.
 */
const CONSONANT_TO_TEXT_HACK: Record<string, string> = {
  B: 'buh', CH: 'chuh', D: 'duh', DH: 'thuh', F: 'fff', G: 'guh', HH: 'huh', JH: 'juh',
  K: 'kuh', L: 'lll', M: 'mmm', N: 'nnn', NG: 'ng', P: 'puh', R: 'rrr', S: 'sss',
  SH: 'shuh', T: 'tuh', TH: 'thuh', V: 'vvv', W: 'wuh', Y: 'yuh', Z: 'zzz', ZH: 'zhuh',
}

const VOWEL_TO_TEXT_HACK: Record<string, string> = {
  AA: 'ah', AE: 'a', AO: 'aw', AW: 'ow', AY: 'eye', EH: 'eh', ER: 'er',
  EY: 'ay', IH: 'ih', IY: 'ee', OW: 'oh', OY: 'oy', UH: 'uh', UW: 'oo',
}

export function phonemeToTextHack(phoneme: string): string {
  const base = stripStress(phoneme)
  if (base === 'AH') {
    return phoneme.endsWith('0') ? 'uh' : 'uh'
  }
  return CONSONANT_TO_TEXT_HACK[base] ?? VOWEL_TO_TEXT_HACK[base] ?? ''
}
