import { useState } from 'react'
import {
  ArrowRight, Maximize, Minimize, Proportions, RotateCcw, Timer,
  Volume1, Volume2, VolumeX, Zap,
} from 'lucide-react'
import { motion } from 'motion/react'
import { defaults, MAX_POINTS, parsePoints, parseDuration } from './timeline'
import type { usePointAnimation } from './usePointAnimation'

type Props = {
  counter: ReturnType<typeof usePointAnimation>
  originalRatio: boolean
  toggleRatio: () => void
  expanded: boolean
  toggleFullscreen: () => void
}

const steps = [-1000, -500, -100, 100, 500, 1000]

export function PointControls({ counter, originalRatio, toggleRatio, expanded, toggleFullscreen }: Props) {
  const { points, running, transition, volume } = counter
  const [currentText, setCurrentText] = useState<string | null>(null)
  const [targetText, setTargetText] = useState(String(defaults.end))
  const [durationText, setDurationText] = useState(defaults.duration.toFixed(2))

  const start = currentText === null ? points : parsePoints(currentText)
  const target = parsePoints(targetText)
  const duration = parseDuration(durationText)
  const repeat = !running && transition && points === target && transition.end === target
  const applied = running && transition?.end === target
  const invalidPoints = target === null || start === null
  const canApply = !invalidPoints && duration !== null && !applied && (start !== target || repeat)
  const base = running && transition ? transition.end : points

  function adjust(delta: number) {
    if (duration === null) return
    // Repeated taps accumulate on the intended total, even between frames.
    const next = Math.min(MAX_POINTS, Math.max(0, base + delta))
    setCurrentText(null)
    setTargetText(String(next))
    counter.changeTo(next, duration)
  }

  const muteLabel = volume ? '음소거' : '음소거 해제'
  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.45 ? Volume1 : Volume2
  const screenLabel = expanded ? '전체 화면 종료' : '전체 화면'
  const ratioLabel = originalRatio ? '와이드 화면으로 전환' : '원본 비율로 전환'
  const error = invalidPoints ? '포인트는 0부터 999,999,999까지 정수로 입력해 주세요.'
    : duration === null ? '변화 시간은 0.3초부터 10초까지 입력해 주세요.'
    : counter.audioError ? '효과음을 사용할 수 없어 숫자만 변경합니다.' : null

  return (
    <form className="point-controls" onSubmit={event => {
      event.preventDefault()
      if (!canApply || duration === null || target === null || start === null) return
      setCurrentText(null)
      setTargetText(String(target))
      counter.changeTo(target, duration, repeat ? transition.start : start)
    }}>
      <div className="fields">
        <label>
          현재 포인트
          <span className="field">
            <input
              aria-label="현재 포인트" aria-invalid={start === null} inputMode="numeric"
              value={currentText ?? points} onFocus={e => e.target.select()}
              onChange={e => {
                const text = e.target.value
                setCurrentText(text)
                counter.setImmediately(parsePoints(text) ?? points)
              }}
            />
            <span className="unit">LP</span>
          </span>
        </label>
        <ArrowRight className="direction" size={20} aria-hidden />
        <label>
          목표 포인트
          <span className="field">
            <input
              aria-label="목표 포인트" aria-invalid={target === null} inputMode="numeric"
              value={targetText} onFocus={e => e.target.select()}
              onChange={e => setTargetText(e.target.value)}
            />
            <span className="unit">LP</span>
          </span>
        </label>
        <label className="duration">
          변화 시간
          <span className="field">
            <Timer size={17} />
            <input
              aria-label="변화 시간" aria-invalid={duration === null} inputMode="decimal"
              value={durationText} onFocus={e => e.target.select()}
              onChange={e => setDurationText(e.target.value)}
            />
            초
          </span>
        </label>
        <motion.button
          type="submit" className="apply" disabled={!canApply}
          whileTap={canApply ? { scale: 0.97 } : undefined}
        >
          {repeat ? <RotateCcw size={17} /> : <Zap size={17} fill="currentColor" />}
          {applied ? '변경 중' : repeat ? '다시 적용' : '적용하기'}
        </motion.button>
      </div>

      {error && <p className="error" role="status">{error}</p>}
      <div className="tools">
        <div className="quick-adjust" role="group" aria-label="빠른 조정">
          {steps.map(step => (
            <button
              key={step} type="button" className={step > 0 ? 'plus' : 'minus'}
              disabled={duration === null || (step < 0 ? base === 0 : base === MAX_POINTS)}
              onClick={() => adjust(step)}
            >{step > 0 ? '+' : '−'}{Math.abs(step).toLocaleString('en-US')}</button>
          ))}
        </div>
        <div className="options">
          <button type="button" title={muteLabel} aria-label={muteLabel} onClick={counter.toggleMute}>
            <VolumeIcon size={20} />
          </button>
          <input
            className="volume-range" aria-label="음량" type="range" min="0" max="1" step="0.01"
            value={volume} aria-valuetext={Math.round(volume * 100) + '%'}
            style={{ backgroundSize: volume * 100 + '% 4px' }}
            onChange={e => counter.changeVolume(e.target.valueAsNumber)}
          />
          <button
            type="button" aria-label={ratioLabel} title={ratioLabel} aria-pressed={originalRatio}
            onClick={toggleRatio}
          ><Proportions size={20} /></button>
          <button type="button" aria-label={screenLabel} title={screenLabel} onClick={toggleFullscreen}>
            {expanded ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>
    </form>
  )
}
