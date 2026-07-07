/** letters = each letter/letter-team's sound; syllables = each syllable read naturally; word = the whole word. */
export type SpeedPreset = 'letters' | 'syllables' | 'word'

export const SPEED_PRESETS: Record<SpeedPreset, { rate: number; gapMs: number }> = {
  letters: { rate: 0.5, gapMs: 300 },
  syllables: { rate: 0.8, gapMs: 200 },
  word: { rate: 1.0, gapMs: 0 },
}

function getVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  return voices.find((v) => v.lang?.toLowerCase().startsWith('en')) ?? voices[0]
}

function makeUtterance(text: string, rate: number): SpeechSynthesisUtterance {
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = rate
  utterance.lang = 'en-US'
  const voice = getVoice()
  if (voice) utterance.voice = voice
  return utterance
}

export function stopSpeaking(): void {
  window.speechSynthesis.cancel()
}

export function speak(text: string, rate = 1): Promise<void> {
  return new Promise((resolve) => {
    stopSpeaking()
    const utterance = makeUtterance(text, rate)
    utterance.onend = () => resolve()
    utterance.onerror = () => resolve()
    window.speechSynthesis.speak(utterance)
  })
}

export interface SpeakSequenceOptions {
  rate: number
  gapMs: number
  onChunkStart?: (index: number) => void
  onChunkEnd?: (index: number) => void
}

export async function speakSequence(chunks: string[], options: SpeakSequenceOptions): Promise<void> {
  stopSpeaking()
  for (let i = 0; i < chunks.length; i++) {
    options.onChunkStart?.(i)
    await new Promise<void>((resolve) => {
      const utterance = makeUtterance(chunks[i], options.rate)
      utterance.onend = () => resolve()
      utterance.onerror = () => resolve()
      window.speechSynthesis.speak(utterance)
    })
    options.onChunkEnd?.(i)
    if (i < chunks.length - 1 && options.gapMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, options.gapMs))
    }
  }
}
