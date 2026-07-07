import { useRef, type ChangeEvent } from 'react'

interface SyllableSliderProps {
  count: number
  onScrub: (index: number) => void
  disabled: boolean
}

export function SyllableSlider({ count, onScrub, disabled }: SyllableSliderProps) {
  const debounceRef = useRef<number | null>(null)

  if (count <= 1) return null

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const index = Number(e.target.value)
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    debounceRef.current = window.setTimeout(() => onScrub(index), 80)
  }

  return (
    <input
      className="syllable-slider"
      type="range"
      min={0}
      max={count - 1}
      step={1}
      defaultValue={0}
      disabled={disabled}
      onChange={handleChange}
      aria-label="Scrub through each sound"
    />
  )
}
