import { useState, type FormEvent } from 'react'

interface WordInputProps {
  onSubmit: (word: string) => void
}

export function WordInput({ onSubmit }: WordInputProps) {
  const [value, setValue] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const cleaned = value.trim().toLowerCase().replace(/[^a-z]/g, '')
    if (cleaned) onSubmit(cleaned)
  }

  return (
    <form className="word-input" onSubmit={handleSubmit}>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Type any word…"
        autoFocus
        spellCheck={false}
        autoComplete="off"
      />
      <button type="submit">Break it down</button>
    </form>
  )
}
