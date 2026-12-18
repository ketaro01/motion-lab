import { Activity, useLayoutEffect, useRef, useState, type ComponentType, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { motion } from 'motion/react'
import { LifePoints } from './life-point/LifePoints'
import { Typing } from './typing/Typing'

export const animations = [
  { id: 'life-points', label: 'Life Points', View: LifePoints },
  { id: 'typing', label: 'Typing', View: Typing },
]

type Work = { id: string, label: string, View: ComponentType }
type GalleryProps = { category: 'animation' | 'chart', works: Work[], selected: Work }

function WorkTabs({ selected, category, works }: GalleryProps) {
  const strip = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState(false)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(true)

  useLayoutEffect(() => {
    const scroller = strip.current!
    const active = scroller.querySelector<HTMLElement>('[aria-selected="true"]')!

    function syncEdges() {
      setAtStart(scroller.scrollLeft < 1)
      setAtEnd(scroller.scrollWidth - scroller.scrollLeft - scroller.clientWidth < 1)
    }

    function fit() {
      const list = scroller.firstElementChild!
      setOverflow(list.scrollWidth > scroller.parentElement!.clientWidth + 1)
      const left = active.offsetLeft
      const right = left + active.offsetWidth
      if (left < scroller.scrollLeft) scroller.scrollLeft = left
      else if (right > scroller.scrollLeft + scroller.clientWidth) scroller.scrollLeft = right - scroller.clientWidth
      syncEdges()
    }

    const observer = new ResizeObserver(fit)
    observer.observe(scroller)
    observer.observe(scroller.firstElementChild!)
    scroller.addEventListener('scroll', syncEdges)
    fit()
    return () => {
      observer.disconnect()
      scroller.removeEventListener('scroll', syncEdges)
    }
  }, [selected])

  function move(direction: number) {
    const el = strip.current!
    el.scrollBy({ left: direction * el.clientWidth * .8 })
  }

  function navigate(event: KeyboardEvent) {
    // Focus can move again before the previous hashchange has rendered.
    const links = Array.from(strip.current!.querySelectorAll('a'))
    const index = links.findIndex(link => link === document.activeElement)
    if (index < 0) return
    const count = works.length
    const destinations: Record<string, number> = {
      ArrowLeft: (index - 1 + count) % count,
      ArrowRight: (index + 1) % count,
      Home: 0,
      End: count - 1,
    }
    const next = destinations[event.key]
    if (next === undefined) return
    event.preventDefault()
    const link = links[next]
    link.focus({ preventScroll: true })
    link.click()
  }

  return (
    <div className="tab-bar">
      {overflow && (
        <button aria-label="앞쪽 탭 보기" onClick={() => move(-1)} disabled={atStart}>
          <ChevronLeft size={17} />
        </button>
      )}
      <div className="tab-scroller" ref={strip}>
        <div className="work-tabs" role="tablist" aria-label={category === 'chart' ? '차트 작품' : '애니메이션 작품'} onKeyDown={navigate}>
          {works.map((work, index) => (
            <a
              key={work.id}
              id={'tab-' + work.id}
              role="tab"
              aria-selected={selected === work}
              aria-controls={'panel-' + work.id}
              tabIndex={selected === work ? 0 : -1}
              href={'#' + category + '/' + work.id}
              onKeyDown={e => {
                if (e.key === ' ') {
                  e.preventDefault()
                  e.currentTarget.click()
                }
              }}
            >
              <span aria-hidden>{String(index + 1).padStart(2, '0')}</span>
              {work.label}
              {selected === work && (
                <motion.i layoutId="work-indicator" transition={{ type: 'spring', stiffness: 480, damping: 38 }} />
              )}
            </a>
          ))}
        </div>
      </div>
      {overflow && (
        <button aria-label="뒤쪽 탭 보기" onClick={() => move(1)} disabled={atEnd}>
          <ChevronRight size={17} />
        </button>
      )}
    </div>
  )
}

function WorkPanel({ work, active }: { work: Work, active: boolean }) {
  const [visited, setVisited] = useState(active)
  useLayoutEffect(() => {
    if (active) setVisited(true)
  }, [active])

  return (
    <div
      className="work-panel"
      role="tabpanel"
      id={'panel-' + work.id}
      aria-labelledby={'tab-' + work.id}
      hidden={!active}
    >
      {(active || visited) && (
        <Activity mode={active ? 'visible' : 'hidden'}>
          <work.View />
        </Activity>
      )}
    </div>
  )
}

export function WorkGallery({ selected, category, works }: GalleryProps) {
  return (
    <div className="gallery">
      <h1 className="sr-only">{selected.label}</h1>
      <WorkTabs selected={selected} category={category} works={works} />
      {works.map(work => <WorkPanel key={work.id} work={work} active={selected === work} />)}
    </div>
  )
}
