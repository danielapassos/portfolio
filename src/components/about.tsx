'use client'

import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import Image from 'next/image'
import { Wind } from 'lucide-react'
import { pickSnowLinks } from '@/lib/shortcuts'
import { buttonSounds } from './contact'
import { Powder, type Brush } from './passport/powder'
import { Snowfall } from './passport/snowfall'
import styles from './about.module.css'

const teams = [
  'Developer and Builder Engagement',
  'Developer Content Marketing',
  'Developer and Builder Creators',
  'Builder Community',
]

const motionPreference = () => matchMedia('(prefers-reduced-motion: reduce)')

// Draw only in the browser and keep the result (including an empty one)
// through snow replays, theme changes and trips to a post and back.
let pageLinks: ReturnType<typeof pickSnowLinks> | undefined

function SnowLinks({ onAbout }: { onAbout: () => void }) {
  const [links, setLinks] = useState<ReturnType<typeof pickSnowLinks>>([])
  useEffect(() => {
    pageLinks ??= pickSnowLinks()
    setLinks(pageLinks)
  }, [])

  if (!links.length) return null
  return (
    <nav aria-label="Snow shortcuts" className={styles.shortcuts}>
      <span id="snow-new-tab" hidden>Opens in a new tab</span>
      {links.map(({ label, href, icon, spot, x, y, tilt }, index) => {
        const external = href.startsWith('https://')
        return (
          <a key={href} href={href} data-spot={spot} aria-label={label}
            aria-describedby={external ? 'snow-new-tab' : undefined}
            target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}
            style={{ '--dx': x + '%', '--dy': y + 'px', '--tilt': tilt + 'deg' } as CSSProperties}
            {...buttonSounds(index + 1, href === '#about' ? onAbout : undefined)}>
            <Image src={`/${external ? 'images/buttons' : 'buttons/icons'}/${icon}.webp`} width={64} height={64} alt=""
              loading="eager" draggable={false} unoptimized />
          </a>
        )
      })}
    </nav>
  )
}

function TeamName({ covered, revealed }: { covered: boolean; revealed: boolean }) {
  const [frame, setFrame] = useState({ current: 0, previous: 0 })
  const [playing, play] = useState<'reveal' | 'hover' | null>(null)
  const current = covered ? 0 : frame.current
  const next = (current + 1) % teams.length
  const flipping = !covered && current !== frame.previous

  // Keep the snow registered to the original words. Once uncovered, show
  // each team in the sentence once, then leave the full name in place.
  useEffect(() => {
    if (covered) setFrame({ current: 0, previous: 0 })
    play(revealed && !covered && !motionPreference().matches ? 'reveal' : null)
  }, [covered, revealed])

  useEffect(() => {
    if (!playing || covered || motionPreference().matches) return
    const delay = current === 0 ? (playing === 'hover' ? 150 : 800) : 1200
    const timer = window.setTimeout(() => {
      setFrame({ current: next, previous: current })
      if (next === 0) play(null)
    }, delay)
    // The automatic pass can start while focus is still on the snow control.
    function stop(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      play(null)
      setFrame({ current: 0, previous: current })
    }
    window.addEventListener('keydown', stop)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', stop)
    }
  }, [current, next, covered, playing])

  function goTo(index: number) {
    play(null)
    setFrame({ current: index, previous: current })
  }

  return (
    <button type="button" className={styles.team} data-longest={teams[0]}
      aria-label={teams[current]} aria-describedby="team-roles"
      onPointerEnter={event => {
        if (event.pointerType === 'mouse' && !covered && !playing && !motionPreference().matches) play('hover')
      }}
      onPointerLeave={event => {
        if (event.pointerType === 'mouse' && playing !== 'reveal') goTo(0)
      }}
      onFocus={event => { if (event.target.matches(':focus-visible')) play(null) }}
      onBlur={() => goTo(0)}
      onClick={() => goTo(next)}
      onKeyDown={event => {
        if (event.key === 'Escape') goTo(0)
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          goTo(event.key === 'ArrowLeft' ? (current + teams.length - 1) % teams.length : next)
        }
      }}>
      {flipping && (
        <span key={'out-' + frame.previous} aria-hidden="true" className={styles.outgoing}>
          {teams[frame.previous]}
        </span>
      )}
      <span key={current} className={flipping ? styles.incoming : undefined}
        onAnimationEnd={() => setFrame({ current, previous: current })}>
        {teams[current]}
      </span>
    </button>
  )
}

export function About() {
  const wrap = useRef<HTMLDivElement>(null)
  const brush = useRef<Brush>(null)
  const clearButton = useRef<HTMLButtonElement>(null)
  const last = useRef<{ x: number; y: number; scroll: number; pending?: boolean } | null>(null)
  const [covered, cover] = useState(true)
  const [revealed, reveal] = useState(false)
  const [snowPass, setSnowPass] = useState(0)
  const finish = useCallback(() => {
    last.current = null
    if (clearButton.current?.matches(':focus-visible')) {
      wrap.current?.querySelector<HTMLButtonElement>('h1 button')?.focus({ preventScroll: true })
    }
    cover(false)
    reveal(true)
  }, [])

  // A receipt links here even when the reader has already brushed off the bio.
  useEffect(() => {
    function replay() {
      if (location.hash !== '#snow') return
      cover(true)
      reveal(false)
      setSnowPass(pass => pass + 1)
      history.replaceState(history.state, '', '#about')
    }
    replay()
    window.addEventListener('hashchange', replay)
    return () => window.removeEventListener('hashchange', replay)
  }, [])

  // A fresh pass down from the ID brings the powder back. Leave the bio
  // uncovered as long as the reader stays here or continues down the page.
  useEffect(() => {
    const section = wrap.current?.closest('section')
    if (covered || !section) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) {
        cover(true)
        reveal(false)
      }
    }, { rootMargin: '0px 0px -60px 0px' })
    observer.observe(section)
    return () => observer.disconnect()
  }, [covered])

  // Chrome can treat a quick sweep as a fling and swallow the next tap.
  // Claim just the horizontal strokes, leaving scrolling and zoom native.
  useEffect(() => {
    const area = wrap.current
    if (!area || !covered) return
    let origin: Touch | undefined
    function start(event: TouchEvent) {
      origin = event.touches.length === 1 ? event.touches[0] : undefined
    }
    function move(event: TouchEvent) {
      if (!origin || !event.cancelable || event.touches.length !== 1) return
      const touch = event.touches[0]
      if (Math.abs(touch.clientX - origin.clientX) > Math.abs(touch.clientY - origin.clientY)) {
        event.preventDefault()
      }
    }
    area.addEventListener('touchstart', start, { passive: true })
    area.addEventListener('touchmove', move, { passive: false })
    return () => {
      area.removeEventListener('touchstart', start)
      area.removeEventListener('touchmove', move)
    }
  }, [covered])

  function sweep(event: PointerEvent<HTMLDivElement>) {
    if (!brush.current || !event.isPrimary) return
    if (event.target !== event.currentTarget) { lift(); return }
    const { clientX: x, clientY: y } = event
    const point = last.current
    const scroll = window.scrollY
    // Wait for a tap or a sideways stroke. A vertical scroll will cancel
    // the pointer without leaving a thumbprint in the snow.
    if (event.type === 'pointerdown' && event.pointerType === 'touch') {
      last.current = { x, y, scroll, pending: true }
      return
    }
    if (event.type === 'pointermove') {
      if (!point) { last.current = { x, y, scroll }; return }
      if (point.x === x && point.y === y) return
      if (point.pending && Math.abs(x - point.x) < Math.max(5, Math.abs(y - point.y))) return
    }
    if (point && point.scroll !== scroll) brush.current.lift()
    last.current = { x, y, scroll }
    const rect = event.currentTarget.getBoundingClientRect()
    if (point?.pending && event.type === 'pointermove') {
      brush.current.at((point.x - rect.left) / rect.width, (point.y - rect.top) / rect.height)
    }
    brush.current.at((x - rect.left) / rect.width, (y - rect.top) / rect.height)
  }

  function lift() {
    last.current = null
    brush.current?.lift()
  }

  return (
    <section id="about" aria-label="About Dani" className={styles.about}>
      {covered && (
        <button ref={clearButton} type="button" className={styles.dust} onClick={() => brush.current?.blow()}>
          <Wind size={15} strokeWidth={1.6} /> Clear snow
        </button>
      )}
      <div id="snow" ref={wrap} className={styles.wrap} data-covered={covered}
        onPointerMove={sweep} onPointerDown={sweep} onPointerLeave={lift} onPointerCancel={lift}
        onPointerUp={event => {
          if (last.current?.pending) sweep(event)
          lift()
        }}>
        {covered && (
          <Fragment key={snowPass}>
            <Powder kind="bio" ref={brush} onClear={finish} />
            <Snowfall bio />
          </Fragment>
        )}
        <h1 onFocus={event => { if (event.target.matches(':focus-visible')) cover(false) }}>
          <span>Dani Bauer leads the </span>
          <TeamName covered={covered} revealed={revealed} />
          <span> team at <a href="https://developers.openai.com/">OpenAI</a>.</span>
        </h1>
        <span id="team-roles" className="sr-only">
          Activate to cycle through {teams.slice(1).join(', ')}. Escape restores the full team name.
        </span>
      </div>
      <SnowLinks onAbout={() => brush.current?.blow()} />
    </section>
  )
}
