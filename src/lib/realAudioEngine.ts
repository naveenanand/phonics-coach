let currentAudio: HTMLAudioElement | null = null

export function stopRealAudio(): void {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.currentTime = 0
    currentAudio = null
  }
}

/** Plays a pre-recorded phoneme clip to completion (or until stopRealAudio() is called). */
export function playRealAudio(url: string): Promise<void> {
  return new Promise((resolve) => {
    const audio = new Audio(url)
    currentAudio = audio
    audio.onended = () => {
      currentAudio = null
      resolve()
    }
    audio.onerror = () => {
      currentAudio = null
      resolve()
    }
    audio.play().catch(() => {
      currentAudio = null
      resolve()
    })
  })
}

/** Plays a sequence of real phoneme recordings back to back (for multi-phoneme graphemes). */
export async function playRealAudioSequence(urls: string[]): Promise<void> {
  for (const url of urls) {
    await playRealAudio(url)
  }
}
