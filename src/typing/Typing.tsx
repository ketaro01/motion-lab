import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Maximize, Minimize, Plus, RotateCcw, RotateCw, Volume2, VolumeX, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useFullscreen } from '../useFullscreen'
import { DEFAULT_TEXT } from './text'
import { Ribbons } from './Ribbons'
import { TypedText } from './TypedText'
import { useKeySound } from './useKeySound'
import './typing.css'

const themes = [
  { id: 'violet', label: '바이올렛' },
  { id: 'mint', label: '민트' },
  { id: 'peach', label: '피치' },
  { id: 'silver', label: '실버' },
]
const first = { id: 0, text: DEFAULT_TEXT }

export function Typing() {
  const [rows, setRows] = useState([first])
  const [preview, setPreview] = useState({ lines: [DEFAULT_TEXT], revision: 0 })
  const [speed, setSpeed] = useState(10)
  const [loop, setLoop] = useState(false)
  const [cursor, setCursor] = useState(true)
  const [showKeys, setShowKeys] = useState(true)
  const sound = useKeySound()
  const [theme, setTheme] = useState(themes[0].id)
  const [composing, setComposing] = useState(false)
  const { expanded, panel, toggleFullscreen } = useFullscreen()
  const nextId = useRef(1)
  const inputs = useRef<HTMLDivElement>(null)
  const screenLabel = expanded ? '전체 화면 종료' : '전체 화면'

  const lines = useMemo(() => rows.map(row => row.text).filter(text => text.trim()), [rows])
  const dirty = lines.length !== preview.lines.length || lines.some((text, i) => text !== preview.lines[i])

  useEffect(() => {
    if (!dirty || composing) return
    const timer = window.setTimeout(() => {
      setPreview(p => ({ lines, revision: p.revision + 1 }))
    }, 320)
    return () => clearTimeout(timer)
  }, [dirty, lines, composing])

  function reset() {
    setRows([first])
    setPreview(p => ({ lines: [DEFAULT_TEXT], revision: p.revision + 1 }))
    setSpeed(10)
    setLoop(false)
    setCursor(true)
    setShowKeys(true)
    setTheme(themes[0].id)
    setComposing(false)
  }

  function addRow() {
    const id = nextId.current++
    setRows(prev => [...prev, { id, text: '' }])
    requestAnimationFrame(() => inputs.current?.querySelector<HTMLInputElement>('#message-' + id)?.focus())
  }

  return (
    <>
      <div className="work-actions">
        <button
          type="button" className="key-audio" aria-pressed={sound.enabled}
          aria-label="타건음" title={sound.enabled ? '타건음 끄기' : '타건음 켜기'}
          onClick={sound.toggle}
        >
          {sound.enabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          <span>타건음</span>
        </button>
        <button className="reset-button" aria-label="초기화" onClick={reset}>
          <RotateCcw size={16} /> 초기화
        </button>
      </div>
      <div className={'motion-panel typing-panel' + (expanded ? ' expanded' : '')} ref={panel}>
        <div className="viewport typing-stage" data-palette={theme}>
          <Ribbons />
          <TypedText
            key={preview.revision} lines={preview.lines} explicit={preview.revision !== 0}
            cursor={cursor} loop={loop} speed={speed} strike={sound.strike} showKeys={showKeys}
          />
        </div>
        <form
          className="typing-controls"
          onSubmit={e => {
            e.preventDefault()
            if (lines.length && !composing) setPreview(p => ({ lines, revision: p.revision + 1 }))
          }}
        >
          <div className="typing-fields">
            <div className="message-editor">
              <label htmlFor={'message-' + rows[0].id}>텍스트</label>
              <div className="message-list" ref={inputs}>
                {rows.map(({ id, text }, i) => (
                  <div key={id} className="field message">
                    <span className="message-index">{String(i + 1).padStart(2, '0')}</span>
                    <input
                      id={'message-' + id} aria-label={'텍스트 ' + (i + 1)} value={text}
                      placeholder="표시할 문구를 입력하세요" autoComplete="off"
                      onCompositionStart={() => setComposing(true)}
                      onCompositionEnd={() => setComposing(false)}
                      onChange={e => setRows(rows.map(r => r.id === id ? { ...r, text: e.target.value } : r))}
                    />
                    {rows.length > 1 && (
                      <button type="button" aria-label={'텍스트 ' + (i + 1) + ' 삭제'}
                        onClick={() => setRows(rows.filter(row => row.id !== id))}
                      ><X size={16} /></button>
                    )}
                  </div>
                ))}
              </div>
              <button type="button" className="add-text" onClick={addRow}>
                <Plus size={16} /> 문구 추가
              </button>
            </div>
            <label className="typing-speed">
              타이핑 속도 <span>{speed} 키/초</span>
              <input
                className="volume-range" type="range" min="2" max="25" step="1" value={speed}
                aria-label="타이핑 속도" aria-valuetext={'초당 ' + speed + '키'}
                style={{ backgroundSize: (speed - 2) / 23 * 100 + '% 4px' }}
                onChange={e => setSpeed(e.target.valueAsNumber)}
              />
            </label>
            <motion.button
              type="submit" className="apply" whileTap={{ scale: .97 }}
              disabled={lines.length === 0}
            >
              <RotateCw size={17} /> {dirty ? '바로 적용' : '다시 시작'}
            </motion.button>
          </div>
          <div className="tools">
            <div className="colors" role="group" aria-label="색상">
              <span>색상</span>
              {themes.map(({ id, label }) => (
                <button key={id} type="button" title={label} aria-label={label} data-palette={id}
                  aria-pressed={id === theme} onClick={() => setTheme(id)}>
                  {id === theme && <Check size={15} />}
                </button>
              ))}
            </div>
            <div className="type-options">
              <button type="button" role="switch" aria-checked={showKeys} onClick={() => setShowKeys(!showKeys)}>
                키 표시 <span />
              </button>
              <button type="button" role="switch" aria-checked={cursor} onClick={() => setCursor(!cursor)}>
                커서 <span />
              </button>
              <button type="button" role="switch" aria-checked={loop} onClick={() => setLoop(!loop)}>
                반복 <span />
              </button>
              <button type="button" aria-label={screenLabel} title={screenLabel} onClick={toggleFullscreen}>
                {expanded ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  )
}
