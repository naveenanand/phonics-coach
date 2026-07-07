import type { SpeedPreset } from '../lib/tts'

interface SpeedControlsProps {
  onPlay: (speed: SpeedPreset) => void
  onStop: () => void
  isSpeaking: boolean
  disabled: boolean
}

export function SpeedControls({ onPlay, onStop, isSpeaking, disabled }: SpeedControlsProps) {
  return (
    <div className="speed-controls">
      <button disabled={disabled || isSpeaking} onClick={() => onPlay('letters')}>
        Letters
      </button>
      <button disabled={disabled || isSpeaking} onClick={() => onPlay('syllables')}>
        Syllables
      </button>
      <button disabled={disabled || isSpeaking} onClick={() => onPlay('word')}>
        Whole word
      </button>
      <button disabled={disabled || !isSpeaking} onClick={onStop} className="stop-button">
        Stop
      </button>
    </div>
  )
}
