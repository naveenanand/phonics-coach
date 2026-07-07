import { phonemeToEspeak } from './phonemes'

interface EspeakWorker {
  set_voice(name: string): void
  set_rate(rate: number): void
  get_samplerate(): number
  list_voices(): Array<{ name: string; identifier: string; languages: unknown[] }>
  synthesize(text: string, callback: (audio: Int16Array, events: unknown[]) => boolean): void
}

interface EspeakModule {
  eSpeakNGWorker: new () => EspeakWorker
}

let modulePromise: Promise<EspeakModule> | null = null
let workerPromise: Promise<EspeakWorker> | null = null
let audioContext: AudioContext | null = null

const TARGET_DURATION_SECONDS = 1

declare global {
  interface Window {
    __espeakModuleReady?: (modulePromise: Promise<EspeakModule>) => void
  }
}

/**
 * espeak-ng.js lives in public/ (a vendored, unprocessed asset - it's a large Emscripten
 * build, not something Vite should bundle/transform). Vite's dev server refuses a plain
 * `import()` of anything under public/, even built at runtime, so we load it via a native
 * `<script type="module">` tag instead - the browser fetches and executes it directly,
 * completely bypassing Vite's module graph/import analysis.
 */
async function loadModule(): Promise<EspeakModule> {
  if (!modulePromise) {
    modulePromise = new Promise<EspeakModule>((resolve, reject) => {
      window.__espeakModuleReady = (mod) => mod.then(resolve, reject)
      const script = document.createElement('script')
      script.type = 'module'
      script.textContent = `
        import createModule from '/espeak/espeak-ng.js'
        window.__espeakModuleReady(createModule())
      `
      script.onerror = () => reject(new Error('Failed to load eSpeak-NG script'))
      document.head.appendChild(script)
    })
  }
  return modulePromise
}

function trySetVoice(worker: EspeakWorker, candidates: string[]): void {
  for (const candidate of candidates) {
    try {
      worker.set_voice(candidate)
      return
    } catch {
      // try next candidate
    }
  }
}

async function getWorker(): Promise<EspeakWorker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const mod = await loadModule()
      const worker = new mod.eSpeakNGWorker()
      trySetVoice(worker, ['en-us', 'en-US', 'gmw/en-US', 'en'])
      worker.set_rate(100)
      return worker
    })()
  }
  return workerPromise
}

function getAudioContext(): AudioContext {
  if (!audioContext) audioContext = new AudioContext()
  return audioContext
}

export async function isEspeakAvailable(): Promise<boolean> {
  try {
    await getWorker()
    return true
  } catch {
    return false
  }
}

let currentSource: AudioBufferSourceNode | null = null
let cancelRequested = false

export function stopEspeak(): void {
  cancelRequested = true
  if (currentSource) {
    try {
      currentSource.stop()
    } catch {
      // already stopped
    }
    currentSource = null
  }
}

function buildEspeakText(arpabetPhonemes: string[]): string {
  const mnemonics = arpabetPhonemes.map(phonemeToEspeak).filter(Boolean).join('')
  return `[[${mnemonics}]]`
}

function padWithSilence(pcm: Int16Array, targetLength: number): Int16Array {
  if (pcm.length >= targetLength) return pcm
  const padded = new Int16Array(targetLength)
  padded.set(pcm, 0)
  return padded
}

/**
 * Synthesizes and plays a sequence of ARPAbet phonemes as one isolated, natural-flowing
 * sound via eSpeak-NG's native phoneme input (`[[...]]`) - something plain-text Web Speech
 * API cannot do (no cross-browser SSML/phoneme support). Each phoneme is synthesized
 * exactly once, at its natural duration - repeating the mnemonic to "sustain" a sound was
 * tried and rejected (it plays as audibly separate repeats, not a smooth hold). The result
 * is padded with trailing silence so every letter takes about the same time to "finish."
 */
export async function speakPhonemes(arpabetPhonemes: string[]): Promise<void> {
  const worker = await getWorker()
  const text = buildEspeakText(arpabetPhonemes)
  if (text === '[[]]') return

  const chunks: Int16Array[] = []
  worker.synthesize(text, (audio) => {
    chunks.push(audio.slice())
    // eSpeak's C callback convention is 0=continue, nonzero=abort - this wrapper maps our
    // return value to 1/0, so `false` here means "keep streaming", not "don't continue".
    return false
  })

  const total = chunks.reduce((sum, c) => sum + c.length, 0)
  if (total === 0) return
  const pcm = new Int16Array(total)
  let offset = 0
  for (const chunk of chunks) {
    pcm.set(chunk, offset)
    offset += chunk.length
  }

  const sampleRate = worker.get_samplerate()
  const finalPcm = padWithSilence(pcm, Math.round(TARGET_DURATION_SECONDS * sampleRate))

  const ctx = getAudioContext()
  const buffer = ctx.createBuffer(1, finalPcm.length, sampleRate)
  const channelData = buffer.getChannelData(0)
  for (let i = 0; i < finalPcm.length; i++) {
    channelData[i] = finalPcm[i] / 32768
  }

  await new Promise<void>((resolve) => {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    currentSource = source
    source.onended = () => {
      currentSource = null
      resolve()
    }
    source.start()
  })
}

export interface SpeakPhonemeGroupsOptions {
  gapMs: number
  onGroupStart?: (index: number) => void
  onGroupEnd?: (index: number) => void
}

/** Speaks a sequence of phoneme groups (one eSpeak utterance each) with a pause between. */
export async function speakPhonemeGroups(groups: string[][], options: SpeakPhonemeGroupsOptions): Promise<void> {
  cancelRequested = false
  for (let i = 0; i < groups.length; i++) {
    if (cancelRequested) break
    options.onGroupStart?.(i)
    await speakPhonemes(groups[i])
    if (cancelRequested) break
    options.onGroupEnd?.(i)
    if (i < groups.length - 1 && options.gapMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, options.gapMs))
      if (cancelRequested) break
    }
  }
}
