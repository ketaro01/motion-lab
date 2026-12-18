import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, FPS, MAX_POINTS, parseDuration, parsePoints, pointsAt } from '../src/life-point/timeline.ts'

test('기본값에서 원본 숫자 116프레임을 유지한다', () => {
  assert.equal(FPS, 30)
  for (let frame = 0; frame < 116; frame++) {
    const value = Math.max(2000 - frame * 20, 0)
    assert.equal(pointsAt(frame / 30, defaults), value)
    assert.equal(pointsAt((frame + 0.999) / 30, defaults), value)
  }
})

test('포인트는 아홉 자리까지 지원하고 천 단위 쉼표도 읽는다', () => {
  assert.equal(parsePoints(' 12,345 '), 12345)
  assert.equal(parsePoints('0'), 0)
  assert.equal(parsePoints('999999999'), MAX_POINTS)
  for (const invalid of ['', ' ', '-1', '12.4', '0,2', 'a', '1e5', '1000000000']) {
    assert.equal(parsePoints(invalid), null)
  }
})

test('변화 시간은 0.3~10초이며 기본값은 100프레임에 맞춘다', () => {
  assert.equal(parseDuration('3.33'), 100 / FPS)
  assert.equal(parseDuration('.3'), 0.3)
  assert.equal(parseDuration('10'), 10)
  for (const invalid of ['0', '', '0.29', '10.01', 'NaN', '-5', '임의값']) {
    assert.equal(parseDuration(invalid), null)
  }
})

test('임의의 범위에서 단조롭게 변하고 지정한 시간에 정확히 도착한다', () => {
  for (const [start, end, duration] of [
    [MAX_POINTS, 1, 0.3], [0, MAX_POINTS, 10], [233, 52, 1.25],
    [8000, 7999, 3], [0, 1, 0.31], [50, 50, 1],
  ]) {
    const range = { start, end, duration }
    assert.equal(pointsAt(0, range), start)
    let previous = start
    for (let i = 1; i < 500; i++) {
      const current = pointsAt(i * duration / 500, range)
      assert.ok(Number.isInteger(current))
      if (end > start) assert.ok(current >= previous && current < end)
      else if (end < start) assert.ok(current <= previous && current > end)
      else assert.equal(current, end)
      previous = current
    }
    assert.equal(pointsAt(duration, range), end)
    assert.equal(pointsAt(duration + 1, range), end)
  }
})
