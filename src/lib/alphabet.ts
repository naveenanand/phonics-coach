/**
 * Each letter's primary/default phonics sound (the one taught first on a standard
 * alphabet chart) - hard c/g, short vowels, consonant y, "kw" for q, "ks" for x.
 * Word-specific sounds (soft c/g, long vowels, etc.) live in phonics.ts and only
 * apply once a letter is in the context of an actual word.
 */
export const ALPHABET_SOUNDS: Record<string, string[]> = {
  a: ['AE1'], b: ['B'], c: ['K'], d: ['D'], e: ['EH1'], f: ['F'], g: ['G'],
  h: ['HH'], i: ['IH1'], j: ['JH'], k: ['K'], l: ['L'], m: ['M'], n: ['N'],
  o: ['AA1'], p: ['P'], q: ['K', 'W'], r: ['R'], s: ['S'], t: ['T'], u: ['AH1'],
  v: ['V'], w: ['W'], x: ['K', 'S'], y: ['Y'], z: ['Z'],
}

export const ALPHABET = Object.keys(ALPHABET_SOUNDS)
