import type { Counts, FlowWindow } from './windows'

export const sample: FlowWindow = {
  inputRate: 100,
  outputRate: 90,
  active: { normal: 148, slow: 40, verySlow: 42 },
  output: { satisfied: 360, tolerating: 70, frustrated: 20 },
}

export const comparison: FlowWindow[] = [
  {
    inputRate: 12.6, outputRate: 11,
    active: { normal: 19, slow: 1, verySlow: 0 },
    output: { satisfied: 50, tolerating: 4, frustrated: 1 },
  },
  { ...sample, outputRate: 58, output: { satisfied: 232, tolerating: 45, frustrated: 13 } },
  {
    inputRate: 500, outputRate: 400,
    active: { normal: 310, slow: 240, verySlow: 180 },
    output: { satisfied: 620, tolerating: 580, frustrated: 800 },
  },
]

export function snapshot(data: FlowWindow) {
  const { inputRate, outputRate, active, output } = data
  const counts: Counts = [active.normal, active.slow, active.verySlow]
  const total = counts[0] + counts[1] + counts[2]
  const weights: Counts = [output.satisfied, output.tolerating, output.frustrated]
  const sum = weights[0] + weights[1] + weights[2]
  const score = outputRate && sum ? (weights[0] + .5 * weights[1]) / sum : null
  return { inputRate, outputRate, counts, total, weights, score }
}

export type Snapshot = ReturnType<typeof snapshot>
