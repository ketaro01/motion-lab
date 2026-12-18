import { useEffect, useRef, useState } from 'react'
import { animate } from 'motion'
import { createLifePointSound } from './sound'
import { defaults, pointsAt } from './timeline'

function createAudio() {
  const context = new AudioContext()
  const gain = context.createGain()
  gain.connect(context.destination)
  return { context, gain }
}

export function usePointAnimation(initial: number = defaults.start) {
  const [points, setPoints] = useState(initial)
  const [transition, setTransition] = useState<{ start: number, end: number } | null>(null)
  const [running, setRunning] = useState(false)
  const [volume, setVolume] = useState(0.55)
  const [audioError, setAudioError] = useState(false)

  const motion = useRef<{ stop: () => void } | null>(null)
  const audio = useRef<ReturnType<typeof createAudio> | null>(null)
  const source = useRef<AudioBufferSourceNode | null>(null)
  const previousVolume = useRef(volume)

  function stop() {
    motion.current?.stop()
    motion.current = null
    source.current?.stop()
    source.current?.disconnect()
    source.current = null
  }

  useEffect(() => {
    setRunning(false)
    return () => {
      stop()
      void audio.current?.context.close()
      audio.current = null
    }
  }, [])

  function sound(duration: number) {
    setAudioError(false)
    try {
      audio.current ??= createAudio()
      const { context, gain } = audio.current
      const node = context.createBufferSource()
      node.buffer = createLifePointSound(duration)
      node.connect(gain)
      gain.gain.value = volume
      source.current = node
      node.start()
      void context.resume().catch(() => {
        if (node === source.current) setAudioError(true)
      })
    } catch {
      // Numbers should still animate if the device cannot initialize Web Audio.
      setAudioError(true)
    }
  }

  function setImmediately(value: number) {
    stop()
    setAudioError(false)
    setRunning(false)
    setTransition(null)
    setPoints(value)
  }

  function changeTo(end: number, duration: number, start = points) {
    if (start === end) {
      setImmediately(end)
      return
    }
    stop()
    const range = { start, end, duration }
    setTransition(range)
    setPoints(start)
    setRunning(true)
    sound(duration)
    motion.current = animate(0, duration, {
      duration,
      ease: 'linear',
      onUpdate: t => setPoints(pointsAt(t, range)),
      onComplete: () => {
        setPoints(end)
        setRunning(false)
      },
    })
  }

  function changeVolume(value: number) {
    if (value > 0) previousVolume.current = value
    setVolume(value)
    if (audio.current) {
      const { gain, context } = audio.current
      gain.gain.setTargetAtTime(value, context.currentTime, 0.01)
    }
  }

  const toggleMute = () => changeVolume(volume > 0 ? 0 : previousVolume.current)

  return {
    points, transition, running, setImmediately, changeTo,
    volume, changeVolume, toggleMute, audioError,
  }
}
