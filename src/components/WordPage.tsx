import { useCallback, useState } from 'react'
import { WordInput } from './WordInput'
import { PhonicsBreakdown } from './PhonicsBreakdown'
import { SpeedControls } from './SpeedControls'
import { SyllableSlider } from './SyllableSlider'
import { syllabify, type Syllable } from '../lib/syllabify'
import { segmentGraphemes, buildPlaybackGroups, type Grapheme } from '../lib/phonics'
import { applyDictionaryPhonemes } from '../lib/align'
import { speak, speakSequence, stopSpeaking, SPEED_PRESETS, type SpeedPreset } from '../lib/tts'
import { speakPhonemeGroup, speakPhonemeGroups, stopAllSound } from '../lib/soundEngine'

const NONE: ReadonlySet<number> = new Set()

export function WordPage() {
  const [word, setWord] = useState('')
  const [syllables, setSyllables] = useState<Syllable[]>([])
  const [graphemes, setGraphemes] = useState<Grapheme[]>([])
  const [activeIndices, setActiveIndices] = useState<ReadonlySet<number>>(NONE)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [engineNotice, setEngineNotice] = useState<string | null>(null)

  const handleSubmit = useCallback(async (newWord: string) => {
    stopAllSound()
    setIsSpeaking(false)
    setWord(newWord)
    const newSyllables = syllabify(newWord)
    const newGraphemes = segmentGraphemes(newWord, newSyllables)
    await applyDictionaryPhonemes(newWord, newGraphemes)
    setSyllables(newSyllables)
    setGraphemes(newGraphemes)
    setActiveIndices(NONE)
    setEngineNotice(null)
  }, [])

  const handlePlay = useCallback(
    async (speed: SpeedPreset) => {
      if (graphemes.length === 0) return
      const preset = SPEED_PRESETS[speed]
      setIsSpeaking(true)

      if (speed === 'letters') {
        // Doubled letters that share one sound (the two "l"s in "hel-lo") are spoken once, not twice.
        const groups = buildPlaybackGroups(graphemes)
        const usedFallback = await speakPhonemeGroups(
          groups.map((g) => g.phonemes),
          {
            gapMs: preset.gapMs,
            onGroupStart: (i) => setActiveIndices(new Set(groups[i].graphemeIndices)),
            onGroupEnd: () => setActiveIndices(NONE),
          },
        )
        setEngineNotice(usedFallback ? 'Using approximate letter sounds — enhanced sound engine unavailable.' : null)
      } else if (speed === 'syllables') {
        await speakSequence(
          syllables.map((s) => s.text),
          {
            rate: preset.rate,
            gapMs: preset.gapMs,
            onChunkStart: (i) => {
              const indices = graphemes.reduce<number[]>((acc, g, idx) => {
                if (g.syllableIndex === i) acc.push(idx)
                return acc
              }, [])
              setActiveIndices(new Set(indices))
            },
            onChunkEnd: () => setActiveIndices(NONE),
          },
        )
      } else {
        setActiveIndices(NONE)
        await speak(word, preset.rate)
      }

      setIsSpeaking(false)
    },
    [graphemes, syllables, word],
  )

  const handleStop = useCallback(() => {
    stopSpeaking()
    stopAllSound()
    setIsSpeaking(false)
    setActiveIndices(NONE)
  }, [])

  const handleScrub = useCallback(
    (index: number) => {
      const target = graphemes[index]
      if (!target) return
      setActiveIndices(new Set([index]))
      void speakPhonemeGroup(target.phonemes)
    },
    [graphemes],
  )

  return (
    <>
      <p className="subtitle">Type any word to hear how it sounds</p>
      <WordInput onSubmit={handleSubmit} />
      {word && (
        <div className="result">
          <PhonicsBreakdown graphemes={graphemes} activeIndices={activeIndices} />
          <SpeedControls
            onPlay={handlePlay}
            onStop={handleStop}
            isSpeaking={isSpeaking}
            disabled={graphemes.length === 0}
          />
          <SyllableSlider key={word} count={graphemes.length} onScrub={handleScrub} disabled={isSpeaking} />
          {engineNotice && <p className="engine-notice">{engineNotice}</p>}
        </div>
      )}
    </>
  )
}
