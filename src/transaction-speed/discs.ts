import type { Counts } from './windows'

// 속도와 입자 수만 제한하며 수치 표시는 원래 Rate를 사용한다.
export function flowStyle(rate: number, space = 1) {
  if (!rate) return { particles: 0, speed: 0 }
  const load = Math.sqrt(rate)
  return {
    particles: Math.max(1, Math.round(Math.min(44, 2.2 * load) * Math.min(space, 1))),
    speed: Math.min(8, .6 + .14 * load),
  }
}

// 디스크와 입자 모두 적은 건수의 구간까지 최소 한 개씩은 보이게 한다.
export function allocate(counts: Counts, limit: number, proportional = false): Counts {
  const total = counts[0] + counts[1] + counts[2]
  if (!total) return [0, 0, 0]

  const minimum = counts.map(value => Number(value > 0))
  const slots = Math.min(proportional ? Infinity : total, Math.max(minimum[0] + minimum[1] + minimum[2], Math.round(limit)))
  const ideal = counts.map(value => slots * value / total)
  const discs: Counts = [0, 0, 0]
  for (let i = 0; i < 3; i++) discs[i] = Math.max(minimum[i], Math.floor(ideal[i]))

  let remaining = slots - discs[0] - discs[1] - discs[2]
  while (remaining !== 0) {
    const step = Math.sign(remaining)
    let best = -1
    for (let i = 0; i < 3; i++) {
      if (discs[i] + step < minimum[i] || (!proportional && discs[i] + step > counts[i])) continue
      if (best < 0 || step * (ideal[i] - discs[i]) > step * (ideal[best] - discs[best])) best = i
    }
    discs[best] += step
    remaining -= step
  }
  return discs
}
