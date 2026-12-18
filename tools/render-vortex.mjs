// Render once with `node tools/render-vortex.mjs` and FFmpeg. No image or video inputs.
import { spawnSync } from 'node:child_process'

const width = 3000
const height = 1200
const pixels = Buffer.alloc(width * height * 3)
const { sin, cos, exp, sqrt, atan2, PI, min, max } = Math
const clamp = x => max(0, min(1, x))
const bell = x => exp(-x * x)
let seed = 406
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 2 ** 32
}

// Sample angular noise on a circle, so the beams join at the seam.
const noise = Float32Array.from({ length: 8192 }, () => random() ** 3)
function beams(angle, n) {
  const x = (angle / (2 * PI) + 2) * n
  const i = Math.floor(x)
  const t = (x - i) ** 2 * (3 - 2 * (x - i))
  return noise[i % n] * (1 - t) + noise[(i + 1) % n] * t
}

for (let py = 0, i = 0; py < height; py++) {
  for (let px = 0; px < width; px++) {
    const x = (px - width / 2) / (height * 0.6)
    const y = (py - height / 2) / (height * 0.5)
    const r = sqrt(x * x + y * y)
    const a = atan2(y, x)
    const fade = bell(r / 1.34)
    const core = bell(r / 0.69)
    const violet = sin(a * 2 + 1.1 + r) * sin(a * 2 + 2.1) * 0.24 +
      0.49 + 0.34 * Math.tanh(2.4 * x) - 0.19 * Math.tanh(y * 2)
    const hue = clamp(violet)
    const blue = bell((r - 0.9) / 0.66)
    const rays = (0.5 + 0.5 * cos(8 * a + r * 0.24 - 0.23)) ** 5
    const rayLight = (0.44 * rays + 0.34 * beams(a, 78) + 0.14 * beams(a, 330)
      + 0.1 * beams(a, 860)) * bell((r - 0.83) / 0.94)
    // Six arms wind out of the pearl-white center, thinning at the edges.
    const phase = 2 * PI * (r * 19.5 - r * r * 1.64) - 6 * a
    const spiral = (0.5 + 0.5 * cos(phase)) ** 2
    const filament = (0.5 + 0.5 * cos(phase + 0.85)) ** 15
    const ringLight = (spiral * 0.15 + filament * 0.115) *
      (0.6 + 0.4 * sin(4 * a + 2 * r + 0.8 * sin(phase / 6))) *
      bell((r - 0.95) / 0.82)
    const inner = (0.5 + 0.5 * cos(phase)) ** 5 * bell(r / 0.56)
    const glow = 0.74 * core + 0.16 * fade + 0.052 * bell(r / 0.32) - 0.155 * inner
    const dust = (random() + random() - 1) * 4
    const light = ringLight + rayLight * (0.5 - 0.25 * core)
    const peak = 1 - 0.85 * core
    pixels[i++] = 255 * clamp(0.021 + glow + (0.069 + 0.22 * hue) * blue * peak
      + light * (0.71 + hue * 0.35) + dust / 255)
    pixels[i++] = 255 * clamp(0.024 + glow + (0.27 - 0.21 * hue) * blue * peak
      + light * (0.94 - hue * 0.26) + dust / 255)
    pixels[i++] = 255 * clamp(0.088 + 0.9 * glow + 0.57 * blue * peak
      + light + dust / 255)
  }
}

// Sprinkle pinpoints of light on the outer part of the field.
for (let n = 0; n < 860; n++) {
  const x = random() * width
  const y = random() * height
  const size = 0.35 + random() ** 3 * 1.7
  const intensity = (0.15 + random() * 0.81) * clamp(Math.abs(x / width - 0.5) * 4)
  const radius = Math.ceil(8 * size)
  for (let py = Math.floor(y - radius); py <= y + radius; py++) {
    for (let px = Math.floor(x - radius); px <= x + radius; px++) {
      if (px < 0 || px >= width || py < 0 || py >= height) continue
      const d = Math.hypot(px - x, py - y) / size
      const value = intensity * (bell(d) + 0.21 * bell(d / 3.1))
      const j = (py * width + px) * 3
      for (let channel = 0; channel < 3; channel++) {
        pixels[j + channel] = min(255, pixels[j + channel] + (210 + 40 * channel) * value)
      }
    }
  }
}
const result = spawnSync('ffmpeg', [
  '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'rgb24',
  '-video_size', width + 'x' + height, '-i', '-', '-frames:v', '1',
  '-quality', '93', 'src/life-point/vortex.webp',
], { input: pixels, stdio: ['pipe', 'inherit', 'inherit'] })
if (result.error) throw result.error
process.exitCode = result.status
