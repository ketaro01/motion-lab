import { useState } from 'react'
import { useFullscreen } from '../useFullscreen'
import { ArrowUpRight, RotateCcw } from 'lucide-react'
import { numerals } from './numerals'
import { defaults } from './timeline'
import { PointControls } from './PointControls'
import { usePointAnimation } from './usePointAnimation'

function Counter({ points, slots }: { points: number, slots: number }) {
  const digits = String(points)
  const scale = 4 / slots
  return (
    <svg className="counter" viewBox="0 0 1394 1080" role="img" aria-label={points + ' 포인트'}>
      <g fillRule="evenodd" transform={'translate(114 ' + (519 - 200 * scale) + ') scale(' + scale + ')'}>
        {Array.from(digits, (digit, i) => {
          const column = slots - digits.length + i
          return <path key={column} transform={'translate(' + 277 * column + ' 0)'} d={numerals[digit]} />
        })}
      </g>
    </svg>
  )
}

export function LifePoints() {
  const counter = usePointAnimation()
  const [resetKey, setResetKey] = useState(0)
  const [originalRatio, setOriginalRatio] = useState(false)
  const { expanded, panel, toggleFullscreen } = useFullscreen()
  const range = counter.transition
  const largest = range ? Math.max(range.start, range.end) : counter.points
  const slots = Math.max(4, String(largest).length)

  function reset() {
    counter.setImmediately(defaults.start)
    setOriginalRatio(false)
    setResetKey(key => key + 1)
  }

  return (
    <>
      <div className="work-actions">
        <a href="https://www.youtube.com/watch?v=Ucxce_1nJgM" target="_blank" rel="noreferrer"
          aria-label="원본 영상 새 창에서 열기">
          원본 영상 <ArrowUpRight size={16} />
        </a>
        <button className="reset-button" onClick={reset} aria-label="초기화">
          <RotateCcw size={16} /> 초기화
        </button>
      </div>

      <div className={expanded ? 'motion-panel expanded' : 'motion-panel'} ref={panel}>
        <div className="viewport">
          <div className={originalRatio ? 'stage original-ratio' : 'stage'}>
            <Counter points={counter.points} slots={slots} />
          </div>
        </div>
        <PointControls
          key={resetKey}
          counter={counter}
          originalRatio={originalRatio}
          toggleRatio={() => setOriginalRatio(!originalRatio)}
          expanded={expanded}
          toggleFullscreen={toggleFullscreen}
        />
      </div>
    </>
  )
}
