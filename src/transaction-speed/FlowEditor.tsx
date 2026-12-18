import { useState } from 'react'
import { Play } from 'lucide-react'
import { validateWindow, type FlowWindow } from './windows'

type EditorProps = {
  item: FlowWindow
  multiple: boolean
  onEdit: (value: FlowWindow | null) => void
  onPlay: () => void
}

function readWindow(form: HTMLFormElement) {
  const field = (name: string) => (form.elements.namedItem(name) as HTMLInputElement).valueAsNumber
  return validateWindow({
    inputRate: field('inputRate'),
    outputRate: field('outputRate'),
    active: { normal: field('normal'), slow: field('slow'), verySlow: field('verySlow') },
    output: { satisfied: field('satisfied'), tolerating: field('tolerating'), frustrated: field('frustrated') },
  })
}

export function FlowEditor({ item, multiple, onEdit, onPlay }: EditorProps) {
  const [error, setError] = useState('')
  function update(form: HTMLFormElement) {
    try {
      const value = readWindow(form)
      setError('')
      onEdit(value)
    } catch (err) {
      setError((err as Error).message)
      onEdit(null)
    }
  }

  return (
    <form className="flow-editor" noValidate onChange={e => update(e.currentTarget)}
      onSubmit={e => { e.preventDefault(); if (!error) onPlay() }}>
      <div className="flow-rates">
        <Field name="inputRate" label="유입률" unit="RPS" value={item.inputRate} />
        <Field name="outputRate" label="완료율" unit="TPS" value={item.outputRate} />
      </div>
      <div className="flow-counts" role="group" aria-label="진행 중 건수">
        <Field name="normal" label="정상" band={0} value={item.active.normal} />
        <Field name="slow" label="느림" band={1} value={item.active.slow} />
        <Field name="verySlow" label="매우 느림" band={2} value={item.active.verySlow} />
      </div>
      <div className="flow-counts" role="group" aria-label="완료 분포">
        <Field name="satisfied" label="만족" band={0} value={item.output.satisfied} />
        <Field name="tolerating" label="허용" band={1} value={item.output.tolerating} />
        <Field name="frustrated" label="불만" band={2} value={item.output.frustrated} />
      </div>
      <button className="apply" type="submit" disabled={!!error} title="반복 없이 처음부터 한 번 재생">
        <Play size={15} fill="currentColor" />{multiple ? '전체 1회 재생' : '5초 1회 재생'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  )
}

function Field({ name, label, unit, band, value }: {
  name: string, label: string, unit?: string, band?: number, value: number,
}) {
  return (
    <label data-band={band} data-long={String(value).length > 6}>
      <span>{label}{unit && <small>{unit}</small>}</span>
      <input name={name} type="number" min={0} max={unit ? 1_000_000 : 9_999_999}
        step={unit ? 'any' : 1} inputMode={unit ? 'decimal' : 'numeric'} required
        defaultValue={value} aria-label={label} title={String(value)} autoComplete="off" />
    </label>
  )
}
