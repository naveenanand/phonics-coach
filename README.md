# Phonics Coach

Type any English word and learn exactly how to pronounce it: see it broken into
syllables and letter-sound groups (graphemes), hear each individual sound, each
syllable, or the whole word, and scrub through the sounds with a slider.

## How it works

- **Grapheme segmentation** — a rule-based engine splits any word (real or invented)
  into phonics letter-teams, constrained by a rule-based syllabifier.
- **Ground-truth pronunciations** — real dictionary words are checked against the
  [CMU Pronouncing Dictionary](https://github.com/words/cmu-pronouncing-dictionary)
  (134k words, ARPAbet); a safe aligner maps its phonemes back onto the letter chips
  and falls back to the rule engine on any ambiguity.
- **Three-tier audio**:
  1. Real human phoneme recordings (Wikimedia Commons, see attribution below)
  2. [eSpeak-NG](https://github.com/espeak-ng/espeak-ng) WASM synthesis via native
     phoneme input, for sounds without a clean open-licensed recording
  3. Browser Web Speech API as a last resort, and for syllable/whole-word playback

## Development

```
npm install
npm run dev
```

## Audio attribution & licenses

- Phoneme recordings in `public/audio/phonemes/` are from
  [Wikimedia Commons IPA charts](https://commons.wikimedia.org/wiki/Category:IPA_charts),
  licensed **CC BY-SA 3.0** (mostly recorded by Peter Isotalo).
- `public/espeak/` contains the unmodified
  [@echogarden/espeak-ng-emscripten](https://github.com/echogarden-project/espeak-ng-emscripten)
  build of [eSpeak-NG](https://github.com/espeak-ng/espeak-ng), licensed **GPL-3.0**
  (license text in `public/espeak/COPYING`; source available at the links above).
- The CMU Pronouncing Dictionary data is public domain / permissively licensed
  (see the [cmu-pronouncing-dictionary](https://github.com/words/cmu-pronouncing-dictionary) package).
