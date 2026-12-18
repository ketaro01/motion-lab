import { useEffect, useRef, useState } from 'react'

export function useFullscreen() {
  const [expanded, setExpanded] = useState(false)
  const panel = useRef<HTMLDivElement>(null)

  async function toggleFullscreen() {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else if (expanded) {
      setExpanded(false)
    } else {
      try {
        await panel.current!.requestFullscreen()
      } catch {
        setExpanded(true)
      }
    }
  }

  useEffect(() => {
    const onFullscreen = () => setExpanded(document.fullscreenElement === panel.current)
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'Escape') setExpanded(false)
    }
    onFullscreen()
    document.addEventListener('fullscreenchange', onFullscreen)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreen)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  return { expanded, panel, toggleFullscreen }
}
