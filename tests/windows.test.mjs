import assert from 'node:assert/strict'
import { test } from 'node:test'
import { estimateCount, parseWindows, validateWindow, WINDOW_MS } from '../src/transaction-speed/windows.ts'

const sample = {
  inputRate: 12.6,
  outputRate: 11,
  active: { normal: 148, slow: 40, verySlow: 42 },
  output: { satisfied: 40, tolerating: 8, frustrated: 2 },
}

test('단일 구간과 여러 구간을 순서대로 읽고 정의된 필드만 반환한다', () => {
  const first = { ...sample, stamp: 123, active: { ...sample.active, total: 230 } }
  const second = { ...sample, inputRate: 1_000_000 }
  assert.deepEqual(parseWindows(JSON.stringify(first)), [sample])
  assert.deepEqual(parseWindows(JSON.stringify([first, second])), [sample, second])
  assert.equal(parseWindows(JSON.stringify(Array(60).fill(sample))).length, 60)
})

test('문법 오류와 구간 개수, 오류가 난 구간의 위치를 알린다', () => {
  for (const text of ['', '{', '[1,]']) assert.throws(() => parseWindows(text), /JSON/)
  for (const list of [[], Array(61).fill(sample)]) {
    assert.throws(() => parseWindows(JSON.stringify(list)), /1~60/)
  }
  assert.throws(() => parseWindows(JSON.stringify([sample, { ...sample, active: {} }])), /2번째 구간.*normal/)
})

test('누락·상속된 필드, 숫자로 쓴 문자열, 유효 범위 밖의 값을 거부한다', () => {
  assert.throws(() => validateWindow(null), /객체/)
  assert.throws(() => validateWindow(Object.create(sample)), /inputRate/)
  assert.throws(() => validateWindow({ ...sample, output: [] }), /output/)
  for (const inputRate of [-1, 1_000_001, Infinity, NaN, null, true, '12.6', '']) {
    assert.throws(() => validateWindow({ ...sample, inputRate }), /inputRate/)
  }
  for (const slow of [-1, 0.5, 10_000_000, false, '0']) {
    assert.throws(() => validateWindow({ ...sample, active: { ...sample.active, slow } }), /slow/)
  }
})

test('완료율이 양수일 때만 완료 분류가 필요하며 합계는 비율로 사용한다', () => {
  const zero = {
    inputRate: 0, outputRate: 0,
    active: { normal: 0, slow: 0, verySlow: 0 },
    output: { satisfied: 0, tolerating: 0, frustrated: 0 },
  }
  assert.deepEqual(validateWindow(zero), zero)
  assert.deepEqual(validateWindow({ ...sample, outputRate: 0 }).output, sample.output)
  assert.throws(() => validateWindow({ ...zero, outputRate: 0.1 }), /완료율/)
  assert.equal(validateWindow({ ...sample, outputRate: 0.1 }).outputRate, 0.1)
})

test('5초 구간의 누적 환산 건수는 소수 Rate에 경과 시간을 곱한 뒤 내림한다', () => {
  assert.equal(WINDOW_MS, 5000)
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(s => estimateCount(12.6, s * 1000)), [0, 12, 25, 37, 50, 63])
  assert.equal(estimateCount(100.5, 5000), 502)
  assert.equal(estimateCount(9.28, 3125), 29)
  assert.equal(estimateCount(9.28, 3124.99), 28)
  assert.equal(estimateCount(10, -1), 0)
  assert.equal(estimateCount(10, 6000), 50)
})
