import { Activity, useEffect, useState } from 'react'
import { ChartNoAxesColumn, Layers, Moon, Sparkles, Sun } from 'lucide-react'
import { motion } from 'motion/react'
import { WorkGallery, animations } from './AnimationGallery'
import { TransactionSpeed } from './transaction-speed/TransactionSpeed'

const charts = [
  { id: 'transaction-speed', label: 'Transaction Speed', View: TransactionSpeed },
]

const sections = [
  { id: 'animation', label: 'Animation', icon: Layers },
  { id: 'chart', label: 'Chart', icon: ChartNoAxesColumn },
  { id: 'effect', label: 'Effect', icon: Sparkles },
]

function currentRoute() {
  const [category, work] = location.hash.slice(1).split('/')
  const section = sections.find(item => item.id === category) ?? sections[0]
  const works = section.id === 'chart' ? charts : animations
  return { section, selected: works.find(item => item.id === work) ?? works[0] }
}

export function App() {
  const [{ section, selected }, setRoute] = useState(currentRoute)
  const isChart = section.id === 'chart'
  const [light, setLight] = useState(() => localStorage.getItem('motion-theme') === 'light')

  useEffect(() => {
    const onHash = () => setRoute(currentRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.title = (section.id === 'effect' ? section.label : selected.label) + ' · Motion Lab'
  }, [section, selected])

  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f5f5f7' : '#0b0b0e')
    localStorage.setItem('motion-theme', light ? 'light' : 'dark')
  }, [light])

  const themeLabel = light ? '다크 모드로 전환' : '라이트 모드로 전환'

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#animation">
            <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" width="37" height="34" />
            Motion Lab
          </a>
          <nav aria-label="카테고리">
            {sections.map(({ id, label, icon: Icon }) => (
              <a key={id} href={'#' + id} aria-current={section.id === id ? 'page' : undefined}>
                {section.id === id && (
                  <motion.span
                    className="active-tab"
                    layoutId="active-tab"
                    transition={{ type: 'spring', stiffness: 500, damping: 42 }}
                  />
                )}
                <Icon size={17} strokeWidth={2} />
                {label}
              </a>
            ))}
          </nav>
          <button
            className="theme-switch"
            title={themeLabel}
            aria-label={themeLabel}
            onClick={() => setLight(!light)}
          >
            {light ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </div>
      </header>
      <main>
        <Activity mode={isChart ? 'visible' : 'hidden'}>
          <WorkGallery category="chart" works={charts} selected={isChart ? selected : charts[0]} />
        </Activity>
        {!isChart && (
          <motion.div
            key={section.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            {section.id === 'animation' ? (
              <WorkGallery category="animation" works={animations} selected={selected} />
            ) : (
              <div className="empty">
                <section.icon size={46} strokeWidth={1.55} />
                <h1>{section.label}</h1>
                <p>아직 등록된 이펙트가 없습니다.</p>
              </div>
            )}
          </motion.div>
        )}
      </main>
    </>
  )
}
