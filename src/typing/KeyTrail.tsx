import { useLayoutEffect, useRef } from 'react'
import { ArrowBigUp, Delete, Space } from 'lucide-react'
import type { Stroke } from './text'

function KeyFace({ value }: { value?: string }) {
  if (!value) return <Delete size="1.2em" />
  if (/^\s$/.test(value)) return <Space size="1.35em" />
  const shifted = /^[A-Zㄲㄸㅃㅆㅉㅒㅖ]$/.test(value)
  return <>{shifted && <ArrowBigUp size=".85em" />}{value.toUpperCase()}</>
}

const spacing = 1.22

export function KeyTrail({ strokes, step, speed }: { strokes: Stroke[], step: number, speed: number }) {
  // Only build the last four caps. New keystrokes displace older ones to the left.
  const length = Math.min(4, step)
  const track = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const row = track.current!
    const offset = step < 2 ? 0 : step <= 4 ? spacing / 2 : spacing
    const shift = row.animate(
      [{ transform: 'translateX(' + offset + 'em)' }, { transform: 'translateX(0)' }],
      { duration: Math.min(88, 550 / speed), easing: 'ease-out' },
    )
    const fade = row.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { delay: 680, duration: 260, fill: 'forwards' },
    )
    return () => {
      shift.cancel()
      fade.cancel()
    }
  }, [step, speed])

  return (
    <div className="key-trail" ref={track} aria-hidden>
      {Array.from({ length }, (_, i) => {
        const position = step - length + i
        return (
          <div className="key-slot" key={position} style={{ left: (i - (length - 1) / 2) * spacing + 'em' }}>
            <kbd><KeyFace value={strokes[position]?.key} /></kbd>
          </div>
        )
      })}
    </div>
  )
}
