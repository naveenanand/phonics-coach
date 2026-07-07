import { phonemeToAudioUrl, hasRealAudioForAll } from './realAudio'
import { playRealAudioSequence, stopRealAudio } from './realAudioEngine'
import { speakPhonemes as speakPhonemesEspeak, stopEspeak, isEspeakAvailable } from './espeakEngine'
import { speak as speakTextHack, stopSpeaking as stopTextHackSpeaking } from './tts'
import { phonemeToTextHack } from './phonemes'

export function stopAllSound(): void {
  stopRealAudio()
  stopEspeak()
  stopTextHackSpeaking()
}

export type SoundTier = 'real' | 'espeak' | 'fallback'

/**
 * Speaks one phoneme group, preferring real recorded audio (no eSpeak load needed at all),
 * then eSpeak-NG synthesis, then a last-resort text approximation via the browser's voice.
 * eSpeak is only ever loaded (its 24MB asset fetched) when a phoneme actually needs it -
 * most common words are covered entirely by real audio and never trigger that download.
 */
export async function speakPhonemeGroup(phonemes: string[]): Promise<SoundTier> {
  if (hasRealAudioForAll(phonemes)) {
    const urls = phonemes.map((p) => phonemeToAudioUrl(p)).filter((u): u is string => u !== null)
    await playRealAudioSequence(urls)
    return 'real'
  }
  if (await isEspeakAvailable()) {
    await speakPhonemesEspeak(phonemes)
    return 'espeak'
  }
  await speakTextHack(phonemes.map(phonemeToTextHack).join(' '), 0.6)
  return 'fallback'
}

export interface SpeakPhonemeGroupsOptions {
  gapMs: number
  onGroupStart?: (index: number) => void
  onGroupEnd?: (index: number) => void
}

/** Speaks a sequence of phoneme groups with a pause between each. Returns true if any
 * group had to use the last-resort text approximation (eSpeak unavailable). */
export async function speakPhonemeGroups(groups: string[][], options: SpeakPhonemeGroupsOptions): Promise<boolean> {
  let usedFallback = false
  for (let i = 0; i < groups.length; i++) {
    options.onGroupStart?.(i)
    const tier = await speakPhonemeGroup(groups[i])
    if (tier === 'fallback') usedFallback = true
    options.onGroupEnd?.(i)
    if (i < groups.length - 1 && options.gapMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, options.gapMs))
    }
  }
  return usedFallback
}
