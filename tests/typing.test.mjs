import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_TEXT, keyDelay, splitText, typingSteps, typingStrokes } from '../src/typing/text.ts'

test('영문 기본 문구를 한 글자씩 표시한다', () => {
  assert.equal(DEFAULT_TEXT, 'I am a developer.')
  assert.deepEqual(splitText(DEFAULT_TEXT), [...DEFAULT_TEXT])
  assert.deepEqual(typingSteps('I am.'), ['I', 'I ', 'I a', 'I am', 'I am.'])
})

test('한글 자모와 결합 문자, 복합 이모지를 한 글자로 처리한다', () => {
  const characters = ['한', '\u1112\u1161\u11AB', 'e\u0301', '👩🏽‍💻', '🇰🇷']
  assert.deepEqual(splitText(characters.join('')), characters)
})

test('빈 문자열과 공백, 줄바꿈을 그대로 보존한다', () => {
  assert.deepEqual(splitText(''), [])
  assert.deepEqual(typingSteps(''), [])
  assert.deepEqual(splitText('  가\n\t나\r\n '), [' ', ' ', '가', '\n', '\t', '나', '\r\n', ' '])
})

test('한글을 초성부터 조합하고 뒤에 모음이 오면 임시 받침을 다음 초성으로 옮긴다', () => {
  assert.deepEqual(typingSteps('한글'), ['ㅎ', '하', '한', '한ㄱ', '한그', '한글'])
  assert.deepEqual(typingSteps('가나'), ['ㄱ', '가', '간', '가나'])
  assert.deepEqual(typingSteps('안녕하세요'), [
    'ㅇ', '아', '안', '안ㄴ', '안녀', '안녕', '안녕ㅎ', '안녕하',
    '안녕핫', '안녕하세', '안녕하셍', '안녕하세요',
  ])
})

test('복합 받침과 이중 모음은 두 키, Shift 자모는 한 키로 입력한다', () => {
  assert.deepEqual(typingSteps('값'), ['ㄱ', '가', '갑', '값'])
  assert.deepEqual(typingSteps('읽다'), ['ㅇ', '이', '일', '읽', '읽ㄷ', '읽다'])
  assert.deepEqual(typingSteps('갑사'), ['ㄱ', '가', '갑', '값', '갑사'])
  assert.deepEqual(typingSteps('됐다'), ['ㄷ', '도', '돼', '됐', '됐ㄷ', '됐다'])
  assert.deepEqual(typingSteps('가짜'), ['ㄱ', '가', '가ㅉ', '가짜'])
  assert.deepEqual(typingSteps('꽉'), ['ㄲ', '꼬', '꽈', '꽉'])
})

test('공백, 구두점, 이모지, NFD 자모를 원문대로 보존한다', () => {
  const nfd = '가나'.normalize('NFD')
  assert.deepEqual(typingSteps(nfd), ['ㄱ', '가'.normalize('NFD'), '간'.normalize('NFD'), nfd])
  const text = '가 👩🏽‍💻!\n' + nfd
  const steps = typingSteps(text)
  assert.deepEqual(steps.slice(0, 6), ['ㄱ', '가', '가 ', '가 👩🏽‍💻', '가 👩🏽‍💻!', '가 👩🏽‍💻!\n'])
  assert.equal(steps.at(-1), text)
})

test('조합 중에 누른 자모와 완성 글자를 구분한다', () => {
  const strokes = typingStrokes('한글')
  assert.equal(strokes.map(s => s.key).join(''), 'ㅎㅏㄴㄱㅡㄹ')
  assert.deepEqual(strokes.map(s => s.composing), [true, true, false, true, true, false])
  assert.equal(typingStrokes('값 꽉!').map(s => s.key).join(''), 'ㄱㅏㅂㅅ ㄲㅗㅏㄱ!')
  assert.equal(typingStrokes('가나')[2].key, 'ㄴ')
  assert.equal(typingStrokes('👩🏽‍💻').length, 1)
})

test('단어 안보다 띄어쓰기와 구두점 뒤에서 길게 쉬며 설정한 속도를 반영한다', () => {
  const strokes = typingStrokes('Hi there, yes. OK')
  const interval = i => keyDelay(strokes, i, 10)
  assert.ok(interval(1) < interval(3))
  assert.ok(interval(3) < interval(9))
  assert.ok(interval(9) < interval(14))
  assert.ok(keyDelay(strokes, 4, 5) > keyDelay(strokes, 4, 15))
})
