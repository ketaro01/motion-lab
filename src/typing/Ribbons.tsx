import { memo, useId } from 'react'

// Each family of curves fans out between two cubic Bézier paths.
function ribbon(from: number[], to: number[], count: number) {
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    const points = from.map((v, j) => (v + (to[j] - v) * t).toFixed(1))
    return 'M' + points.slice(0, 2).join(' ') + ' C' + points.slice(2).join(' ')
  })
}

const waves = [
  ribbon(
    [-20, 298, 205, 525, 365, 229, 640, 365, 898, 491, 933, 271, 1220, 332],
    [-20, 410, 275, 65, 450, 617, 780, 422, 1032, 263, 1178, 535, 1220, 448], 46,
  ),
  ribbon(
    [-20, 465, 380, 310, 599, 572, 870, 365, 1070, 212, 1120, 216, 1220, 240],
    [-20, 535, 256, 374, 668, 516, 881, 354, 1149, 152, 1158, 404, 1220, 397], 38,
  ),
  ribbon(
    [-20, 159, 120, 76, 196, 160, 397, 51, 633, -78, 952, 35, 1220, -90],
    [-20, 16, 173, 245, 440, -135, 624, 4, 731, 85, 991, -124, 1220, 94], 29,
  ),
]

export const Ribbons = memo(function Ribbons() {
  const id = useId()
  return (
    <svg className="ribbons" aria-hidden viewBox="0 0 1200 480" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="1200">
          <stop stopColor="var(--ice)" />
          <stop offset=".32" stopColor="var(--tint)" />
          <stop offset=".59" stopColor="var(--tint)" />
          <stop offset=".88" stopColor="var(--ice)" />
          <stop offset="1" stopColor="var(--tint)" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={'url(#' + id + ')'} strokeWidth=".85">
        {waves.map((wave, j) => (
          <g key={j} opacity={[0.53, 0.85, 0.22][j]}>
            {wave.map((path, i) => (
              <path key={path} d={path} opacity={0.09 + 0.6 * (1 - i / wave.length) ** 2} />
            ))}
          </g>
        ))}
      </g>
      <g fill="white">
        {Array.from({ length: 112 }, (_, i) => (
          <circle
            key={i} cx={(i * 173.6) % 1200} cy={(13.7 * i * i + 29.1 * i) % 480}
            r={i % 7 === 0 ? 1.45 : 0.9} opacity={.12 + .055 * (i % 9)}
          />
        ))}
      </g>
    </svg>
  )
})
