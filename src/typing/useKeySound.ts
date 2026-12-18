import { useCallback, useInsertionEffect, useLayoutEffect, useRef, useState } from 'react'

type Key = 'key' | 'space' | 'backspace'

function keySample(context: AudioContext, kind: Key) {
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, Math.ceil(rate * 0.105), rate)
  const samples = buffer.getChannelData(0)
  const pitch = { key: 260, space: 155, backspace: 205 }[kind] * (0.94 + Math.random() * 0.12)
  const filter = 1 - Math.exp(-12500 / rate)

  // 키캡의 짧은 공명과 스위치의 마찰음을 섞고 손을 뗄 때는 더 가볍게 울린다.
  function impact(delay: number, frequency: number, level: number) {
    const offset = Math.round(rate * delay)
    let low = 0
    for (let i = offset; i < samples.length; i++) {
      const t = (i - offset) / rate
      const phase = 2 * Math.PI * frequency * t
      const noise = Math.random() * 2 - 1
      low += (noise - low) * filter
      const body = Math.sin(phase) + 0.52 * Math.sin(2.37 * phase) + 0.31 * Math.sin(5.1 * phase)
      const click = (low * 3 + noise * 0.38) * Math.exp(-285 * t)
      samples[i] += level * Math.min(1, t * 2700) * (body * Math.exp(-158 * t) + click)
    }
  }

  impact(0, pitch, 0.036 + Math.random() * 0.009)
  impact(0.035 + Math.random() * 0.016, pitch * 1.64, 0.015)
  return buffer
}

export function useKeySound() {
  const [enabled, setEnabled] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const active = useRef(new Set<AudioBufferSourceNode>())
  const visible = useRef(false)

  const strike = useCallback((kind: Key) => {
    const context = audio.current
    if (!context || !visible.current || document.hidden) return
    const source = context.createBufferSource()
    source.buffer = keySample(context, kind)
    source.connect(context.destination)
    active.current.add(source)
    source.onended = () => {
      source.disconnect()
      active.current.delete(source)
    }
    source.start()
  }, [])

  const toggle = useCallback(() => {
    if (audio.current) {
      void audio.current.close()
      audio.current = null
      active.current.clear()
      setEnabled(false)
      return
    }
    try {
      const context = new AudioContext()
      audio.current = context
      setEnabled(true)
      void context.resume().catch(() => {
        if (audio.current === context) {
          audio.current = null
          setEnabled(false)
          void context.close()
        }
      })
      strike('key')
    } catch {
      setEnabled(false)
    }
  }, [strike])

  // Activity가 숨겨지면 타건을 멈추고, 복귀할 때 사용자가 이미 허용한 컨텍스트를 쓴다.
  useLayoutEffect(() => {
    visible.current = true
    const nodes = active.current
    function sync() {
      if (document.hidden) silence()
      else void audio.current?.resume()
    }
    function silence() {
      for (const node of nodes) {
        node.stop()
        node.disconnect()
      }
      nodes.clear()
      void audio.current?.suspend()
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      visible.current = false
      document.removeEventListener('visibilitychange', sync)
      silence()
    }
  }, [])

  // Activity가 일시적으로 감춰질 때와 달리 실제 제거 시에만 리소스를 해제한다.
  useInsertionEffect(() => () => {
    void audio.current?.close()
    audio.current = null
  }, [])

  return { enabled, toggle, strike }
}
