import { useLayoutEffect, useRef, useState } from 'react'
import { Play, X } from 'lucide-react'
import { estimateCount, parseWindows, type FlowWindow } from './windows'
import type { Snapshot } from './simulation'
import { flowStyle } from './discs'

const labels = ['정상 · 3초 미만', '느림 · 3초 이상 8초 미만', '매우 느림 · 8초 이상']
const apdex = ['만족 · 1.2초 이하', '허용 · 1.2초 초과~4.8초', '불만 · 4.8초 초과 또는 오류']
type Props = {
  mode: 'json' | 'details'
  windows: FlowWindow[]
  data: Snapshot
  load: (items: FlowWindow[]) => void
  close: () => void
}

export function FlowDialog({ mode, windows, data, load, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [text, setText] = useState(() => JSON.stringify(windows.length > 1 ? windows : windows[0], null, 2))
  const [error, setError] = useState('')
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  const input = flowStyle(data.inputRate)
  const output = flowStyle(data.outputRate)
  return (
    <dialog className="speed-details" ref={dialog} aria-labelledby="speed-details-title"
      onCancel={close} onClick={e => { if (e.target === e.currentTarget) close() }}>
      <div>
        <h2 id="speed-details-title">
          {mode === 'json' ? 'JSON 편집' : '트랜잭션 상세'}
          <button aria-label="닫기" onClick={close}><X size={20} /></button>
        </h2>
        {mode === 'json' ? (
          <form onSubmit={e => {
            e.preventDefault()
            try { load(parseWindows(text)) }
            catch (err) { setError((err as Error).message) }
          }}>
            <small>구간 하나 또는 최대 60개 구간의 배열을 입력하세요. 각 구간은 5초씩 재생합니다. output은 완료 입자의 색상 비율을 정합니다.</small>
            <textarea aria-label="구간 JSON" value={text} spellCheck={false} autoCapitalize="off"
              onChange={e => { setText(e.target.value); setError('') }} />
            {error && <p className="error" role="alert">{error}</p>}
            <button className="apply" type="submit"><Play size={15} fill="currentColor" /> 적용하고 재생</button>
          </form>
        ) : (
          <>
            <h3>5초간 누적 환산 건수</h3>
            <table>
              <thead><tr><th>경과</th>{[1, 2, 3, 4, 5].map(t => <th key={t}>{t}초</th>)}</tr></thead>
              <tbody>
                {[data.inputRate, data.outputRate].map((rate, i) => (
                  <tr key={i}><th>{i ? '완료' : '유입'}</th>
                    {[1, 2, 3, 4, 5].map(t => <td key={t}>{estimateCount(rate, t * 1000)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <small>초당 건수에 경과 시간을 곱해 정수로 내린 값입니다. 입자 수는 화면 폭과 부하에 따라 조절합니다.</small>
            <p>유입 · 완료 속도 계수 <b>{input.speed.toFixed(2)} · {output.speed.toFixed(2)}</b></p>
            <h3>진행 중 · {data.total}건</h3>
            {labels.map((name, i) => <p key={name} data-band={i}>{name} <b>{data.counts[i]}건</b></p>)}
            <h3>완료 분포 · Apdex {data.score?.toFixed(2) ?? '—'}</h3>
            {apdex.map((name, i) => <p key={name} data-band={i}>{name} <b>{data.weights[i]}건</b></p>)}
            <small>완료 분포는 색상과 Apdex 계산에 사용합니다. 왼쪽과 오른쪽 입자는 중앙의 진행 건수를 바꾸지 않습니다.</small>
          </>
        )}
      </div>
    </dialog>
  )
}
