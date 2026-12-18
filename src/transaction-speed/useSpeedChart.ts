import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { advanceCursor, WINDOW_MS, type Cursor, type FlowWindow } from './windows'
import { comparison, sample, snapshot } from './simulation'
import { createMotion, drawSpeed, type Shape } from './draw'

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const start = { index: 0, elapsed: 0 }

export function useSpeedChart() {
  const [windows, setWindows] = useState([sample])
  const [saved, setSaved] = useState<FlowWindow[] | null>(null)
  const [revision, setRevision] = useState(0)
  const [invalid, setInvalid] = useState(false)
  const frames = useMemo(() => windows.map(snapshot), [windows])
  const [shape, setShape] = useState<Shape>('plate')
  const [paused, setPaused] = useState(reduceMotion)
  const [repeat, setRepeat] = useState(true)
  const [dialog, setDialog] = useState<'details' | 'json' | null>(null)
  const [hidden, setHidden] = useState(document.hidden)
  const [cursor, setCursor] = useState(start)
  const position = useRef<Cursor>(start)
  const canvas = useRef<HTMLCanvasElement>(null)
  const motion = useRef(createMotion())
  const running = !paused && !dialog && !hidden
  const stillFrame = running ? null : cursor
  const atEnd = cursor.elapsed === WINDOW_MS && cursor.index === windows.length - 1

  function move(index: number, elapsed: number, pause: boolean) {
    position.current = { index, elapsed }
    setCursor(position.current)
    setPaused(pause)
  }

  function edit(item: FlowWindow | null) {
    const index = position.current.index
    setInvalid(item === null)
    if (item) setWindows(previous => previous.map((value, i) => i === index ? item : value))
    move(index, 0, true)
  }

  function playOnce() {
    setRepeat(false)
    move(0, 0, false)
  }

  function load(items: FlowWindow[]) {
    setInvalid(false)
    setRevision(n => n + 1)
    setWindows(items)
    setDialog(null)
    playOnce()
  }

  function compare() {
    setSaved(saved ? null : windows)
    load(saved ?? comparison)
  }

  function reset() {
    setSaved(null)
    setInvalid(false)
    setRevision(n => n + 1)
    setShape('plate')
    setRepeat(true)
    setWindows([sample])
    move(0, 0, reduceMotion())
  }

  function toggle() {
    if (paused && atEnd) move(0, 0, false)
    else setPaused(!paused)
  }

  useEffect(() => {
    const sync = () => setHidden(document.hidden)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  useLayoutEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    let frame = 0
    let last = performance.now()
    let width = 0
    let height = 0

    function draw(delta: number) {
      const { index, elapsed } = position.current
      drawSpeed(ctx, width, height, shape, frames[index], motion.current, elapsed, delta, !running)
    }

    function resize() {
      width = el.clientWidth
      height = el.clientHeight
      const scale = Math.min(window.devicePixelRatio, 3)
      el.width = Math.round(width * scale)
      el.height = Math.round(height * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      draw(0)
    }

    function paint(now: number) {
      const ms = Math.max(0, now - last)
      last = now
      const next = advanceCursor(position.current, ms, frames.length, repeat)
      position.current = next
      setCursor(next)
      draw(ms)
      if (next.elapsed === WINDOW_MS) setPaused(true)
      else frame = requestAnimationFrame(paint)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()
    if (running) frame = requestAnimationFrame(paint)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [running, shape, repeat, frames, stillFrame])

  return {
    canvas, windows, data: frames[cursor.index], cursor, dialog, setDialog, shape, setShape,
    repeat, setRepeat, paused, atEnd, move, load, reset, toggle, edit, revision, invalid,
    playOnce, compare, comparing: !!saved,
  }
}
