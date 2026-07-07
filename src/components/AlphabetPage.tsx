import { useCallback, useState } from 'react'
import { ALPHABET, ALPHABET_SOUNDS } from '../lib/alphabet'
import { speakPhonemeGroup, stopAllSound } from '../lib/soundEngine'

export function AlphabetPage() {
  const [activeLetter, setActiveLetter] = useState<string | null>(null)
  const [engineNotice, setEngineNotice] = useState<string | null>(null)

  const handleClick = useCallback(async (letter: string) => {
    stopAllSound()
    setActiveLetter(letter)
    const tier = await speakPhonemeGroup(ALPHABET_SOUNDS[letter])
    setEngineNotice(tier === 'fallback' ? 'Using approximate letter sounds — enhanced sound engine unavailable.' : null)
    setActiveLetter((current) => (current === letter ? null : current))
  }, [])

  return (
    <div className="alphabet-page">
      <p className="subtitle">Click a letter to hear its sound</p>
      <div className="alphabet-grid">
        {ALPHABET.map((letter) => (
          <button
            key={letter}
            className={`alphabet-tile${activeLetter === letter ? ' active' : ''}`}
            onClick={() => handleClick(letter)}
          >
            {letter.toUpperCase()}
          </button>
        ))}
      </div>
      {engineNotice && <p className="engine-notice">{engineNotice}</p>}
      <p className="attribution">
        Consonant &amp; vowel sounds: recordings from{' '}
        <a href="https://commons.wikimedia.org/wiki/Category:IPA_charts" target="_blank" rel="noreferrer">
          Wikimedia Commons
        </a>{' '}
        (CC BY-SA 3.0, mostly recorded by Peter Isotalo). Diphthongs use synthesized speech.
      </p>
    </div>
  )
}
