import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { keyDelay, splitText, typingStrokes } from './text'
import { KeyTrail } from './KeyTrail'
import type { useKeySound } from './useKeySound'

type Props = {
  lines: string[]
  speed: number
  loop: boolean
  cursor: boolean
  explicit: boolean
  showKeys: boolean
  strike: ReturnType<typeof useKeySound>['strike']
}

export function TypedText({ lines, speed, loop, cursor, explicit, showKeys, strike }: Props) {
  const reducedMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const text = lines[index] ?? ''
  const letters = useMemo(() => splitText(text), [text])
  const strokes = useMemo(() => typingStrokes(text), [text])
  const [step, setStep] = useState(reducedMotion && !explicit ? strokes.length : 0)
  const area = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLDivElement>(null)

  const removed = Math.max(0, step - strokes.length)
  const visible = useMemo(() => (
    removed ? letters.slice(0, -removed) : splitText(strokes[step - 1]?.text ?? '')
  ), [removed, letters, strokes, step])
  const count = visible.length
  const composing = strokes[step - 1]?.composing
  const previousCaret = useRef<{ x: number, y: number } | null>(null)

  useEffect(() => {
    if (!text || (reducedMotion && !explicit)) return
    const complete = step === strokes.length
    if (complete && index === lines.length - 1 && !loop) return

    const cleared = removed === letters.length
    const delay = cleared ? 320 : complete ? 1600 : removed
      ? Math.max(30, (removed === 1 ? 980 : 450) / speed)
      : keyDelay(strokes, step, speed)
    const timer = window.setTimeout(() => {
      if (cleared) {
        setIndex((index + 1) % lines.length)
        setStep(0)
      } else {
        const key = strokes[step]?.key
        strike(!key ? 'backspace' : /\s/.test(key) ? 'space' : 'key')
        setStep(step + 1)
      }
    }, delay)
    return () => clearTimeout(timer)
  }, [step, speed, strokes, text, index, lines.length, removed, letters.length, loop, reducedMotion, explicit, strike])

  // All glyphs take up space before typing starts, keeping line breaks and the baseline fixed.
  useLayoutEffect(() => {
    const box = area.current!
    const label = line.current!
    function fit() {
      if (!box.clientWidth) return
      let low = 12
      let high = Math.max(low, Math.floor(Math.min(box.clientWidth * .095, box.clientHeight * .48, 108)))
      while (low < high) {
        const mid = Math.ceil((low + high) / 2)
        label.style.fontSize = mid + 'px'
        if (label.scrollHeight <= box.clientHeight && label.scrollWidth <= box.clientWidth) low = mid
        else high = mid - 1
      }
      label.style.fontSize = low + 'px'
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    return () => observer.disconnect()
  }, [text])

  useLayoutEffect(() => {
    const box = area.current!
    const marker = box.querySelector<HTMLElement>('.typing-head')
    if (!marker) return
    const bounds = box.getBoundingClientRect()
    const pos = marker.getBoundingClientRect()
    if (pos.bottom > bounds.bottom) box.scrollTop += pos.bottom - bounds.bottom + 4
    else if (pos.top < bounds.top) box.scrollTop -= bounds.top - pos.top + 4

    const caret = marker.querySelector<HTMLElement>('.type-caret')
    const last = previousCaret.current
    const x = pos.right - bounds.left
    const y = pos.top - bounds.top
    previousCaret.current = { x, y }
    if (!caret || !last || !step || reducedMotion) return
    // Don't sweep the cursor across the page when wrapping to a new line.
    const dx = Math.abs(y - last.y) < pos.height * .45 ? last.x - x : 0
    caret.animate([
      { transform: 'translateX(' + dx + 'px) scale(1.45, .76)' },
      { transform: 'translateX(0) scale(1, 1.05)', offset: .72 },
      { transform: 'scale(1)' },
    ], { duration: Math.min(82, 580 / speed), easing: 'cubic-bezier(.2,.76,.4,1)' })
  }, [step, index, reducedMotion, speed])

  let accent = letters.length - 1
  while (accent > 0 && /^\s+$/.test(letters[accent])) accent--
  while (accent > 0 && !/^\s+$/.test(letters[accent - 1])) accent--

  const caret = cursor ? <i className="type-caret" key={step} /> : null
  return (
    <>
      {lines.length > 1 && (
        <span className="line-position" aria-label="현재 문구">
          {String(index + 1).padStart(2, '0')} <span>/</span> {String(lines.length).padStart(2, '0')}
        </span>
      )}
      <div ref={area} className="type-area">
        <p className="sr-only">{text}</p>
        <div ref={line} aria-hidden className="typed-text">
          {count === 0 && <span className="typing-head">{caret}</span>}
          {letters.map((letter, i) => {
            const tint = Math.round(100 * (i - accent) / Math.max(1, letters.length - accent - 1))
            const color = i < accent ? undefined : 'color-mix(in srgb, var(--letter) ' + (100 - tint) + '%, var(--ice))'
            const head = i === count - 1
            return (
              <span
                key={i}
                className={(i < count ? 'ink' : 'pending') + (head ? ' typing-head' : '') + (head && composing ? ' composing' : '')}
                data-glyph={letter}
                style={{ color }}
              >
                {i < count && <span key={visible[i]} className="glyph">{visible[i]}</span>}
                {head && caret}
              </span>
            )
          })}
        </div>
      </div>
      {showKeys && !reducedMotion && <KeyTrail strokes={strokes} step={step} speed={speed} />}
    </>
  )
}
