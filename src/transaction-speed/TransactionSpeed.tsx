import {
  ArrowRight, Braces, ChartNoAxesCombined, ChevronLeft, ChevronRight,
  Maximize, Minimize, Pause, Play, Repeat, RotateCcw,
} from 'lucide-react'
import { useFullscreen } from '../useFullscreen'
import { useSpeedChart } from './useSpeedChart'
import { estimateCount, WINDOW_MS } from './windows'
import { FlowEditor } from './FlowEditor'
import { FlowDialog } from './FlowDialog'
import './transaction-speed.css'

const bands = ['3초 미만', '3~8초', '8초 이상']
const digits = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 6 })

export function TransactionSpeed() {
  const { expanded, panel, toggleFullscreen } = useFullscreen()
  const {
    canvas, windows, cursor, data, shape, setShape, dialog, setDialog, paused, atEnd, repeat, setRepeat,
    move, toggle, reset, load, edit, revision, invalid,
    playOnce, compare, comparing,
  } = useSpeedChart()
  const { index } = cursor
  const elapsed = Math.floor(cursor.elapsed / 10) * 10
  const seconds = (elapsed / 1000).toFixed(2)
  const multiple = windows.length > 1
  const screenLabel = expanded ? '전체 화면 종료' : '전체 화면'
  const playLabel = !paused ? '일시정지' : atEnd ? '다시 재생' : '재생'
  const status = atEnd && paused ? '재생 완료' : paused ? '일시정지' : repeat ? '반복 재생' : '재생 중'

  return (
    <>
      <div className="work-actions">
        <button className="speed-restart" aria-label="JSON 편집" onClick={() => setDialog('json')}>
          <Braces size={17} /> JSON <span>편집</span>
        </button>
        <button className="reset-button" aria-label="초기화" onClick={reset}>
          <RotateCcw size={16} /> 초기화
        </button>
      </div>
      <div className={'motion-panel speed-panel' + (expanded ? ' expanded' : '')} ref={panel}>
        <button className="viewport speed-viewport" aria-haspopup="dialog" onClick={() => setDialog('details')}>
          <span className="speed-header">
            <span className="speed-title">
              액티브 트랜잭션 스피드 <ChevronRight size={18} />
              <span className="speed-status" data-paused={paused}>{status}</span>
            </span>
            <span className="speed-legend">
              {bands.map((label, i) => (
                <span key={label} data-band={i}>{label} <strong>{data.counts[i]}</strong></span>
              ))}
            </span>
          </span>
          <span className="speed-plot">
            <canvas ref={canvas} aria-hidden />
            <span className="speed-total" data-small={data.total < 14} data-empty={!data.total}>
              <span className="sr-only">진행 중 </span>{data.total}
            </span>
          </span>
          <span className="speed-summary" data-wide={[data.inputRate, data.outputRate].some(rate =>
            rate >= 10000 || digits.format(rate).length > 7 || (rate > 0 && rate < .000001))}>
            <Rate label="유입" rate={data.inputRate} elapsed={elapsed} />
            <span className="speed-apdex">Apdex <b>{data.score?.toFixed(2) ?? '—'}</b></span>
            <Rate label="완료" rate={data.outputRate} elapsed={elapsed} />
          </span>
          <span className="sr-only">트랜잭션 상세 보기</span>
        </button>

        <div className="speed-timeline">
          <button type="button" className="flow-play" aria-label={playLabel} title={playLabel}
            onClick={toggle} disabled={invalid}>
            {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
          </button>
          <input type="range" className="volume-range" min={0} max={WINDOW_MS} step={10}
            value={elapsed} aria-label="구간 재생 위치" aria-valuetext={seconds + '초'}
            style={{ backgroundSize: elapsed / WINDOW_MS * 100 + '% 4px' }}
            onChange={e => move(index, e.target.valueAsNumber, true)} />
          <span className="flow-time">{seconds} <span>/ 5.00초</span></span>
          <button type="button" aria-label="반복 재생" aria-pressed={repeat}
            title={repeat ? '반복 끄기' : '반복 켜기'} onClick={() => setRepeat(!repeat)}>
            <Repeat size={18} />
          </button>
          <button type="button" aria-label={screenLabel} title={screenLabel} onClick={toggleFullscreen}>
            {expanded ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>

        <div className="speed-controls">
          <FlowEditor key={revision + '-' + index} item={windows[index]} multiple={multiple}
            onEdit={edit} onPlay={playOnce} />
          <div className="flow-tools">
            <div className="speed-shape" role="group" aria-label="디스크 형태">
              {(['plate', 'round'] as const).map(value => (
                <button key={value} onClick={() => setShape(value)} aria-pressed={shape === value}>
                  <svg width="24" height="20" viewBox="0 0 24 20" fill="currentColor" aria-hidden>
                    {[0, 5, 10, 15].map(x => value === 'round'
                      ? <ellipse key={x} cx={x + 4.5} cy="10" rx="1.9" ry="8" />
                      : <path key={x} d={`M${x + 3} 5l3.5-3v13L${x + 3} 18z`} />)}
                  </svg>
                  {value === 'plate' ? '사각형' : '원형'}
                </button>
              ))}
            </div>
            {multiple && (
              <div className="flow-pages">
                <button aria-label="이전 구간" disabled={invalid || !index} onClick={() => move(index - 1, 0, true)}>
                  <ChevronLeft size={16} />
                </button>
                구간 {index + 1} / {windows.length}
                <button aria-label="다음 구간" disabled={invalid || index === windows.length - 1}
                  onClick={() => move(index + 1, 0, true)}>
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
            <button className="flow-demo" onClick={compare} disabled={invalid && !comparing}
              title={comparing ? '비교 전의 입력값으로 돌아가기' : '12.6 → 100 → 500 RPS 순서로 각 5초 재생'}>
              <ChartNoAxesCombined size={16} /> {comparing ? '내 데이터 복원' : '3구간 비교 예시'}
            </button>
          </div>
        </div>
        {dialog && <FlowDialog mode={dialog} windows={windows} data={data} close={() => setDialog(null)} load={load} />}
      </div>
    </>
  )
}

function Rate({ label, rate, elapsed }: { label: string, rate: number, elapsed: number }) {
  const value = rate > 0 && rate < .000001 ? '<0.000001' : digits.format(rate)
  return (
    <span className="flow-rate">
      <span><ArrowRight size={16} /> {label} <b>{value}</b> 건/초</span>
      <small>환산 <strong>{digits.format(estimateCount(rate, elapsed))}</strong> / {digits.format(estimateCount(rate, WINDOW_MS))}건</small>
    </span>
  )
}
