import { defaults } from './timeline'

const wave = (cycles: number) => Math.sin(2 * Math.PI * cycles)

// 숫자가 멈추는 시점을 기준으로 전환음과 잔향을 함께 이동한다.
export function createLifePointSound(duration: number): AudioBuffer {
  const rate = 48000
  const timeShift = duration - defaults.duration
  const transition = 3.292 + timeShift
  const buffer = new AudioBuffer({ length: Math.round((3.9 + timeShift) * rate), sampleRate: rate })
  const samples = buffer.getChannelData(0)

  function mix(start: number, duration: number, signal: (t: number) => number) {
    const offset = Math.round(start * rate)
    const count = Math.min(Math.round(duration * rate), samples.length - offset)
    for (let i = 0; i < count; i++) {
      // 음의 양끝에 1ms 페이드를 넣어 클릭을 방지한다.
      const fade = Math.min(1, (Math.min(i, count - 1 - i) * 1000) / rate)
      samples[offset + i] += fade * signal(i / rate)
    }
  }

  // 음높이와 박자는 고정하고 전환음 전에 끝낼 수 있는 비프음만 넣는다.
  const leadIn = Math.min(0.15, duration * 0.12)
  function beatTime(beat: number) {
    const shift = Math.min(4, Math.max(0, beat - 11)) * 0.0033
    return leadIn + beat * 0.1262 + shift
  }

  for (let beat = 0; beatTime(beat) + 0.072 <= transition; beat++) {
    const start = beatTime(beat)
    mix(start, 0.072, (t) => {
      const attack = (beat === 0 ? 0.08 : 0.009) * Math.exp(-t / 0.024)
      return (
        (0.103 + attack) * wave(1662.8 * t + 0.008 * wave(t * 146)) +
        0.016 * wave(4100 * t) +
        0.008 * wave(775 * t)
      )
    })
    if (beatTime(beat + 1) + 0.072 <= transition) {
      mix(start + 0.072, 0.054, (t) => 0.009 * wave(4660 * t))
    }
  }

  // 전환음의 저음은 급하게 내려가고 높은 금속성 배음은 조금 늦게 안정된다.
  const harmonics = [1, .85, .5, .45, .3, .28, .2, .22, .25, .18, .16, .12]
  mix(transition, 0.154, (t) => {
    const phase = 468.5 * t + 2.98 * (1 - Math.exp(-t / 0.0105))
    const body = harmonics.reduce((sum, gain, i) =>
      sum + gain * wave(phase * (i + 1) + i * i * 0.13), 0)
    const ring = wave(11244 * t + 1.7 * wave(22 * t)) + 0.88 * wave(11713 * t + wave(19 * t))
      + 0.48 * wave(10776 * t) + 0.5 * wave(8912 * t) + 0.26 * wave(10300 * t)
    const transient = wave(11430 * t + 1.5 * wave(251 * t)) + 0.48 * wave(4460 * t)
    const decay = Math.exp(-t / 0.012)
    const release = Math.min(1, (0.154 - t) / 0.025)
    return release * ((0.013 + 0.052 * decay) * body + 0.022 * ring + 0.063 * decay * transient)
  })

  // 종료음에 두 차례 짧은 잔향을 더한다.
  for (let echo = 0; echo < 3; echo++) {
    mix(3.447 + timeShift + echo * 0.158, 0.158, (t) => {
      const gain = (0.089 + 0.25 * Math.exp(-t / 0.013)) * 0.25 ** echo
      return gain * (
        wave(1756 * t) + 0.14 * wave(6008 * t) + 0.09 * wave(2496 * t)
      )
    })
  }

  return buffer
}
