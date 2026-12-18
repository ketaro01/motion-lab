export const WINDOW_MS = 5000
export type Cursor = { index: number, elapsed: number }

// 정확히 5초에서 정지한 프레임과, 다음 구간의 0초를 구별한다.
export function advanceCursor(cursor: Cursor, ms: number, length: number, loop: boolean): Cursor {
  const elapsed = cursor.elapsed + ms
  const index = cursor.index + Math.floor(elapsed / WINDOW_MS)
  if (!loop && index >= length) return { index: length - 1, elapsed: WINDOW_MS }
  return { index: index % length, elapsed: elapsed % WINDOW_MS }
}

export type Counts = [number, number, number]
export type FlowWindow = {
  inputRate: number
  outputRate: number
  active: { normal: number, slow: number, verySlow: number }
  output: { satisfied: number, tolerating: number, frustrated: number }
}

function fields(value: unknown, name: string) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${name} 항목에 객체를 입력하세요.`)
  }
  return (key: string) => {
    if (!Object.hasOwn(value, key)) throw new Error(`${name}의 ${key} 항목이 없습니다.`)
    return (value as Record<string, unknown>)[key]
  }
}

function rate(value: unknown, label: string) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1_000_000) {
    throw new Error(`${label} 값은 0~1,000,000 사이의 숫자로 입력하세요.`)
  }
  return value
}

function count(value: unknown, label: string) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 9_999_999) {
    throw new Error(`${label} 값은 0~9,999,999 사이의 정수로 입력하세요.`)
  }
  return value
}

export function validateWindow(value: unknown): FlowWindow {
  const get = fields(value, '구간')
  const inputRate = rate(get('inputRate'), '유입률(inputRate)')
  const outputRate = rate(get('outputRate'), '완료율(outputRate)')
  const active = fields(get('active'), 'active')
  const output = fields(get('output'), 'output')
  const result = {
    inputRate, outputRate,
    active: {
      normal: count(active('normal'), '정상(normal)'),
      slow: count(active('slow'), '느림(slow)'),
      verySlow: count(active('verySlow'), '매우 느림(verySlow)'),
    },
    output: {
      satisfied: count(output('satisfied'), '만족(satisfied)'),
      tolerating: count(output('tolerating'), '허용(tolerating)'),
      frustrated: count(output('frustrated'), '불만(frustrated)'),
    },
  }
  if (outputRate > 0 && !Object.values(result.output).some(Boolean)) {
    throw new Error('완료율이 0보다 크면 만족·허용·불만 중 한 항목 이상에 건수를 입력하세요.')
  }
  return result
}

export function parseWindows(text: string): FlowWindow[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('JSON 형식을 확인하세요. 구간 객체 하나 또는 구간 배열을 입력하세요.')
  }
  const items: unknown[] = Array.isArray(data) ? data : [data]
  if (items.length < 1 || items.length > 60) throw new Error('구간은 1~60개까지 입력하세요.')
  return items.map((item, index) => {
    try {
      return validateWindow(item)
    } catch (error) {
      if (!(error instanceof Error)) throw error
      throw new Error(`${index + 1}번째 구간 · ${error.message}`)
    }
  })
}

export function estimateCount(rate: number, elapsedMs: number) {
  const count = rate * Math.max(0, Math.min(WINDOW_MS, elapsedMs)) / 1000
  // 정수 경계에서 부동소수점 오차로 한 건 적게 내림하는 경우를 보정한다.
  return Math.floor(count + count * Number.EPSILON)
}
