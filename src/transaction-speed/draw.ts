import { allocate, flowStyle } from './discs'
import type { Snapshot } from './simulation'
import type { Counts } from './windows'

export type Shape = 'plate' | 'round'
type Context = CanvasRenderingContext2D

const colors = [
  { head: '#189eff', light: '#8cddff', face: '#48b4ff', shade: '#117ee4' },
  { head: '#ff9c13', light: '#ffe599', face: '#ffbb42', shade: '#f38413' },
  { head: '#ff505c', light: '#ffb5b0', face: '#ff706c', shade: '#e63d52' },
]

export function createMotion() {
  return { discs: [0, 0, 0] as Counts, capacity: 0 }
}

// 각 입자의 진행 방향과 상대 속도를 유지하면서 처리량에 따라 밀도를 바꾼다.
function stream(
  ctx: Context, x: number, width: number, size: number, elapsed: number, rate: number, weights: Counts,
) {
  if (!rate) return
  const style = flowStyle(rate, width / (size * 22))
  const [blue, orange, red] = allocate(weights, style.particles, true)
  // 재생 막대를 움직여도 같은 시점에는 항상 같은 위치를 그린다.
  const time = elapsed / 1000 * style.speed + (x === 0 ? 0 : .43)
  const tails = colors.map(({ head }) => {
    const tail = ctx.createLinearGradient(-size * 4.5, 0, 0, 0)
    tail.addColorStop(0, head + '00')
    tail.addColorStop(.65, head + 'be')
    tail.addColorStop(1, head)
    return tail
  })
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, -2 * size, width, 4 * size)
  ctx.clip()
  for (let i = 0; i < blue + orange + red; i++) {
    const lane = (i * 7 + Math.floor(i / 4)) % 3
    const speed = 1 + Math.sin(i * 3.72) * .24
    const progress = (i * .618 + time * speed) % 1
    const band = i < blue ? 0 : i < blue + orange ? 1 : 2
    ctx.save()
    ctx.translate(x + progress * (width + 4 * size), (lane - 1) * size * 1.18)
    ctx.globalAlpha = .76 + .24 * (i * .74 % 1)
    ctx.fillStyle = tails[band]
    ctx.beginPath()
    ctx.roundRect(-4.5 * size, -size * .5, size * 4.5, size, size * .5)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

function discFace(height: number, pitch: number, shape: Shape) {
  const path = new Path2D()
  const half = height / 2
  const depth = Math.max(height * .12, pitch * .84)
  if (shape === 'round') {
    path.ellipse(0, 0, depth, half, 0, 0, Math.PI * 2)
  } else {
    const rise = depth * 1.53
    path.moveTo(-depth, -half + rise)
    path.lineTo(depth, -half)
    path.lineTo(depth, half - rise)
    path.lineTo(-depth, half)
    path.closePath()
  }
  return { path, depth }
}

function stack(ctx: Context, height: number, pitch: number, shape: Shape, discs: Counts) {
  const { path, depth } = discFace(height, pitch, shape)
  const light = colors.map(({ light, face, shade }) => {
    const fill = ctx.createLinearGradient(0, -height / 2, 0, height / 2)
    fill.addColorStop(0, light)
    fill.addColorStop(.18, shade)
    fill.addColorStop(.38, face)
    fill.addColorStop(.65, light)
    fill.addColorStop(.94, face)
    fill.addColorStop(1, shade)
    return fill
  })
  const edge = ctx.createLinearGradient(-depth, 0, depth, 0)
  edge.addColorStop(0, '#ffffff52')
  edge.addColorStop(.38, '#ffffff00')
  edge.addColorStop(1, '#00132f38')
  ctx.lineWidth = Math.min(1.4, pitch * .14)
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#ffffffa6'
  for (let band = 0; band < discs.length; band++) {
    for (let i = 0; i < discs[band]; i++) {
      // 구간 끝의 디스크만 밀어 넣어 나머지 판의 두께는 일정하게 유지한다.
      const portion = Math.min(1, discs[band] - i)
      ctx.translate(portion * pitch, 0)
      ctx.globalAlpha = portion
      ctx.fillStyle = light[band]
      ctx.fill(path)
      ctx.fillStyle = edge
      ctx.fill(path)
      ctx.stroke(path)
    }
  }
}

export function drawSpeed(
  ctx: Context, width: number, height: number, shape: Shape,
  data: Snapshot, motion: ReturnType<typeof createMotion>, elapsed: number, deltaMs: number, still: boolean,
) {
  const capacity = Math.max(3, Math.min(90, Math.floor(width * .74 / 5)))
  const pitch = width * .74 / capacity
  const { total, counts, inputRate, outputRate, weights } = data
  // 초기 230건은 약 70장으로 표현하고, 부하가 커져도 양쪽 입자 영역은 남긴다.
  const target = allocate(counts, capacity * total / (total + 65))
  const resized = motion.capacity > 0 && motion.capacity !== capacity
  motion.capacity = capacity
  const ease = still || resized ? 1 : 1 - Math.exp(-deltaMs * .012)
  for (let i = 0; i < 3; i++) {
    const diff = target[i] - motion.discs[i]
    motion.discs[i] += Math.abs(diff) < .01 ? diff : diff * ease
  }
  const count = motion.discs[0] + motion.discs[1] + motion.discs[2]
  const discHeight = Math.min(height * .72, Math.max(54, width * .09))
  const size = discHeight * .09
  const side = (width - pitch * count) * .5

  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.translate(0, height / 2)
  stream(ctx, 0, side, size, elapsed, inputRate, [1, 0, 0])
  stream(ctx, width - side, side, size, elapsed, outputRate, weights)
  ctx.translate(side - pitch / 2, 0)
  stack(ctx, discHeight, pitch, shape, motion.discs)
  ctx.restore()
}
