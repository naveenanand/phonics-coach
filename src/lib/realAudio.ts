/**
 * Real human-recorded phoneme sounds from Wikimedia Commons (CC BY-SA 3.0 / GFDL,
 * mostly recorded by Peter Isotalo for the IPA chart-with-audio project). Used instead
 * of eSpeak synthesis wherever a clean isolated recording exists. Diphthongs (the sounds
 * in "day", "my", "go", "how", "boy") and the r-colored vowel don't have a clean isolated
 * open-licensed recording - those fall back to eSpeak synthesis.
 */

const AUDIO_BASE = '/audio/phonemes'

// All 24 consonants and all monophthong vowels have real recordings. Diphthongs
// (AY, EY, OW, AW, OY), the r-colored ER, and AH (no isolated schwa/cup recording
// distinguishable by stress) fall back to eSpeak synthesis.
const CONSONANT_FILES = new Set([
  'B', 'P', 'T', 'D', 'K', 'G', 'F', 'V', 'S', 'Z', 'SH', 'ZH', 'HH',
  'CH', 'JH', 'TH', 'DH', 'M', 'N', 'NG', 'L', 'R', 'W', 'Y',
])

const VOWEL_FILES = new Set(['AE', 'EH', 'IH', 'IY', 'AA', 'UH', 'UW', 'AO'])

/** Returns the local audio URL for a phoneme, or null if no real recording is available. */
export function phonemeToAudioUrl(phoneme: string): string | null {
  const base = phoneme.replace(/[0-9]$/, '')
  if (CONSONANT_FILES.has(base) || VOWEL_FILES.has(base)) {
    return `${AUDIO_BASE}/${base}.ogg`
  }
  return null
}

/** True only if every phoneme in the group has a real recording available. */
export function hasRealAudioForAll(phonemes: string[]): boolean {
  return phonemes.length > 0 && phonemes.every((p) => phonemeToAudioUrl(p) !== null)
}
