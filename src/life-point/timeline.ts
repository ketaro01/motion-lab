export const FPS = 30
export const MAX_POINTS = 999_999_999
export const defaults = { start: 2000, end: 0, duration: 100 / FPS }

export function parsePoints(text: string) {
  const clean = text.trim()
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(clean)) return null
  const number = Number(clean.replaceAll(',', ''))
  return number <= MAX_POINTS ? number : null
}

export function parseDuration(text: string) {
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(text.trim())) return null
  const seconds = Number(text)
  if (seconds < 0.3 || seconds > 10) return null
  // The original 100-frame interval is displayed to two decimal places.
  return seconds === 3.33 ? defaults.duration : seconds
}

export function pointsAt(time: number, { start, end, duration }: typeof defaults) {
  if (time >= duration) return end
  if (time <= 0) return start

  const frames = Math.round(duration * FPS)
  const frame = Math.min(frames - 1, Math.floor(time * FPS + 1e-6))
  return start + Math.trunc((end - start) * frame / frames)
}
