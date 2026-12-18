import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comparison, sample, snapshot } from '../src/transaction-speed/simulation.ts'
import { allocate, flowStyle } from '../src/transaction-speed/discs.ts'
import { advanceCursor, estimateCount, validateWindow } from '../src/transaction-speed/windows.ts'

test('초기 스냅샷 230건은 5초 동안의 유입 및 완료 환산 건수와 독립적이다', () => {
  const frame = snapshot(sample)
  assert.deepEqual(frame.counts, [148, 40, 42])
  assert.equal(frame.total, 230)
  assert.equal(estimateCount(frame.inputRate, 5000), 500)
  assert.equal(estimateCount(frame.outputRate, 5000), 450)
  assert.equal(frame.score, 395 / 450)
  const changed = snapshot({ ...sample, inputRate: 800, outputRate: 0 })
  assert.deepEqual(changed.counts, frame.counts)
  assert.equal(changed.score, null)
})

test('구간 전환은 기존 값에 누적하지 않고 새 진행 건수로 교체한다', () => {
  const frames = comparison.map(validateWindow).map(snapshot)
  assert.deepEqual(frames.map(frame => frame.total), [20, 230, 730])
  for (const [index, frame] of frames.entries()) {
    const finished = estimateCount(frame.outputRate, 5000)
    assert.equal(frame.weights.reduce((a, b) => a + b), finished)
    if (index > 0) assert.equal(frames[index - 1].total + 5 * frame.inputRate - finished, frame.total)
  }
})

test('5초 재생은 끝에서 정지하고 반복 재생은 초과 시간을 보존한다', () => {
  const from = { index: 0, elapsed: 4900 }
  assert.deepEqual(advanceCursor(from, 100, 1, false), { index: 0, elapsed: 5000 })
  assert.deepEqual(advanceCursor(from, 150, 1, true), { index: 0, elapsed: 50 })
  assert.deepEqual(advanceCursor(from, 100, 3, false), { index: 1, elapsed: 0 })
  assert.deepEqual(advanceCursor(from, 10500, 3, false), { index: 2, elapsed: 5000 })
  assert.deepEqual(advanceCursor(from, 10500, 3, true), { index: 0, elapsed: 400 })
})

test('입자 밀도와 속도는 소수 Rate, 무유입, 작은 화면, 최대 부하를 처리한다', () => {
  assert.deepEqual(flowStyle(0), { particles: 0, speed: 0 })
  assert.equal(flowStyle(.1).particles, 1)
  assert.equal(flowStyle(12.6).particles, 8)
  assert.equal(flowStyle(100).particles, 22)
  assert.ok(flowStyle(100).speed > flowStyle(12.6).speed)
  assert.equal(flowStyle(100, .5).particles, 11)
  assert.deepEqual(flowStyle(1_000_000), { particles: 44, speed: 8 })
})

test('완료 분포는 건수 비율로만 쓰고 입자 수는 완료율을 따른다', () => {
  assert.deepEqual(allocate([1, 0, 0], 22, true), [22, 0, 0])
  assert.deepEqual(allocate([1, 2, 1], 20, true), [5, 10, 5])
  assert.deepEqual(allocate([500, 1000, 500], 20, true), [5, 10, 5])
})

test('디스크와 입자는 전체 비율을 반영하고 드문 구간도 최소 하나는 보인다', () => {
  assert.deepEqual(allocate([148, 40, 42], 70), [45, 12, 13])
  assert.deepEqual(allocate([46, 50, 4], 22), [10, 11, 1])
  assert.deepEqual(allocate([1, 4000, 1], 40), [1, 38, 1])
  assert.deepEqual(allocate([0, 0, 0], 0), [0, 0, 0])
  assert.deepEqual(allocate([0, 1, 3], 10), [0, 1, 3])
  assert.deepEqual(allocate([1, 2, 3], 1), [1, 1, 1])
})
