import type { Grapheme } from '../lib/phonics'

interface PhonicsBreakdownProps {
  graphemes: Grapheme[]
  activeIndices: ReadonlySet<number>
}

export function PhonicsBreakdown({ graphemes, activeIndices }: PhonicsBreakdownProps) {
  if (graphemes.length === 0) return null

  const groups: Grapheme[][] = []
  for (const g of graphemes) {
    const lastGroup = groups[groups.length - 1]
    if (lastGroup && lastGroup[0].syllableIndex === g.syllableIndex) {
      lastGroup.push(g)
    } else {
      groups.push([g])
    }
  }

  let runningIndex = -1

  return (
    <div className="phonics-breakdown">
      {groups.map((group, gi) => (
        <div className="syllable-group" key={gi}>
          {group.map((g) => {
            runningIndex += 1
            const idx = runningIndex
            const isSilent = g.phonemes.length === 0
            const className = [
              'grapheme-chip',
              activeIndices.has(idx) && 'active',
              isSilent && 'silent',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <span key={idx} className={className} title={isSilent ? 'Silent letter' : undefined}>
                {g.text}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}
