export const DEFAULT_TEXT = 'I am a developer.'

const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' })

export function splitText(text: string): string[] {
  return Array.from(segmenter.segment(text), part => part.segment)
}

// 유니코드 한글 음절 순서에 맞춘 두벌식 키 조합. Shift로 입력하는 자모는 한 키로 센다.
const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
const vowels = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ',
  'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ',
]
const finals = [
  '', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ',
  'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ',
  'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
]

function syllable(char: string) {
  const composed = char.normalize('NFC')
  if (!/^[가-힣]$/.test(composed)) return
  const offset = composed.charCodeAt(0) - 0xac00
  const block = Math.floor(offset / finals.length)
  const initial = Math.floor(block / vowels.length)
  return {
    initial: initials[initial],
    vowel: vowels[block % vowels.length],
    final: finals[offset % finals.length],
    compose(vowel: string, final = '') {
      const stem = initial * vowels.length + vowels.indexOf(vowel)
      const result = String.fromCharCode(0xac00 + stem * finals.length + finals.indexOf(final))
      return char === composed ? result : result.normalize('NFD')
    },
  }
}


export type Stroke = { text: string, key: string, composing: boolean }

export function typingStrokes(text: string): Stroke[] {
  const strokes: Stroke[] = []
  let prefix = ''
  let previous = ''
  for (const char of splitText(text)) {
    const current = syllable(char)
    if (current) {
      const { initial, vowel, final, compose } = current
      const prev = syllable(previous)
      // 다음 모음이 입력되기 전까지는 직전 음절의 받침으로 보일 수 있다.
      const joined = prev && finals.includes(prev.final + initial)
        ? prefix.slice(0, -previous.length) + prev.compose(prev.vowel, prev.final + initial)
        : prefix + initial
      strokes.push({ text: joined, key: initial, composing: true })
      for (let i = 1; i <= vowel.length; i++) {
        const partial = compose(vowel.slice(0, i))
        strokes.push({ text: prefix + partial, key: vowel[i - 1], composing: !!final || i < vowel.length })
      }
      for (let i = 1; i <= final.length; i++) {
        const partial = compose(vowel, final.slice(0, i))
        strokes.push({ text: prefix + partial, key: final[i - 1], composing: i < final.length })
      }
    } else {
      strokes.push({ text: prefix + char, key: char, composing: false })
    }
    prefix += char
    previous = char
  }
  return strokes
}

export function typingSteps(text: string): string[] {
  return typingStrokes(text).map(stroke => stroke.text)
}

// 단어 안에서는 이어 치고, 띄어쓰기와 문장 부호 다음에는 조금 더 오래 쉰다.
export function keyDelay(strokes: Stroke[], step: number, speed: number) {
  const previous = strokes[step - 1]
  const next = strokes[step]
  const interval = 1000 / speed
  if (!previous) return Math.max(150, interval)
  if (!next) return interval

  // 같은 문구의 박자는 다시 시작해도 유지한다.
  const variation = Math.sin(19.71 * step + next.key.charCodeAt(0)) * .17
  let pace = 0.9
  if (/[.!?…。！？]/.test(previous.key)) pace = 3.3
  else if (/[,;:，、]/.test(previous.key)) pace = 2.1
  else if (/\s/.test(previous.key)) pace = 1.6
  else if (/\s/.test(next.key)) pace = .75
  else if (previous.composing) pace = .83
  else if (next.key === previous.key) pace = .67
  else if (/[A-Zㄲㄸㅃㅆㅉㅒㅖ]/.test(next.key)) pace = 1.22

  return Math.min(930, Math.max(32, interval * (pace + variation)))
}
