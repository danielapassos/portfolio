'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { profiles } from '@/lib/shortcuts'
import releases from '@/content/receipts.json'
import type { Profile } from './home'
import { SkinNote } from './skin-note'
import css from './terminal.module.css'

const menu = ['Work history', 'Building', 'Recent writing', 'Contact']

function toggle(section: number) {
  return (current: number) => current === section ? 0 : section
}

// Preserve the last section when a reader comes back from an article.
let lastSection = 3
let started = false

export default function Terminal({ name, stories, roles, activity }: Profile & { activity: ReactNode }) {
  const [current, setCurrent] = useState(lastSection)
  const display = useRef<HTMLElement>(null)
  const year = useRef<HTMLSpanElement>(null)
  const [ready, setReady] = useState(started)
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const from = new Date().getFullYear()
    let frame = 0
    const start = performance.now()
    function skip() {
      cancelAnimationFrame(frame)
      started = true
      setReady(true)
    }
    function wind(time: number) {
      const p = Math.min(1, (time - start) / 950)
      if (year.current) year.current.textContent = String(Math.round(1984 + (from - 1984) * (1-p)**2))
      if (time - start > 1170) skip()
      else frame = requestAnimationFrame(wind)
    }
    function input(event: KeyboardEvent) {
      skip()
      if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
      if (event.key === 'Escape' || event.key === '0') setCurrent(0)
      if (!event.repeat && /^[1-4]$/.test(event.key)) {
        setCurrent(toggle(Number(event.key)))
        display.current?.querySelector<HTMLButtonElement>('[aria-keyshortcuts="' + event.key + '"]')?.focus({ preventScroll: true })
      }
    }
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (started || reduced.matches || document.hidden || navigation?.type === 'back_forward') skip()
    else frame = requestAnimationFrame(wind)
    window.addEventListener('keydown', input)
    window.addEventListener('pointerdown', skip, { once:true })
    window.addEventListener('wheel', skip, { once:true })
    reduced.addEventListener('change', skip)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', input)
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('wheel', skip)
      reduced.removeEventListener('change', skip)
    }
  }, [])
  useEffect(() => {
    lastSection = current
    display.current?.scrollTo(0, 0)
  }, [current])
  return (
    <main id="id" className={css.monitor} data-layout="terminal" data-ready={ready}>
      <div className={css.glass}>
        {!ready && <div aria-hidden="true" className={css.year}><span ref={year} /></div>}
        <section className={css.display} ref={display} aria-label={name + "’s computer"}>
          <div className={css.screen}>
            <header>
              <h1>{name}</h1>
              <span>San Francisco, CA</span>
            </header>
            <hr />
            {menu.map((label, i) => {
              const number = i + 1
              const open = number === current
              const id = 'panel-' + number
              return (
                <div key={label} className={css.row}>
                  <h2>
                    <button type="button" onClick={() => setCurrent(toggle(number))}
                      aria-keyshortcuts={String(number)} aria-expanded={open} aria-controls={id}>
                      <span aria-hidden="true">[{number}]</span>
                      {label}
                      <span aria-hidden="true">{open ? '[-]' : '[+]'}</span>
                    </button>
                  </h2>
                  <div id={id} hidden={!open}>
                    {open && number === 1 && <dl>
                      {roles.map(job => <div key={job.company}>
                        <dt>{job.company}</dt>
                        <dd>{job.title}</dd>
                      </div>)}
                    </dl>}
                    {open && number === 2 && <>
                      {activity}
                      <ul>
                        {releases.map(item => <li key={item.href}>
                          <a href={item.href}>{item.title}</a>
                        </li>)}
                      </ul>
                    </>}
                    {open && number === 3 && <ul>
                      {stories.map(story => (
                        <li key={story.href}>
                          <Link href={story.href} prefetch={false}>{story.title}</Link>
                        </li>
                      ))}
                    </ul>}
                    {open && number === 4 && <ul>
                      {Object.entries(profiles).map(([title, href]) => <li key={href}><a href={href}>{title}</a></li>)}
                    </ul>}
                  </div>
                </div>
              )
            })}
            <span className={css.cursor} aria-hidden="true">&gt; </span>
          </div>
        </section>
        {ready && <SkinNote display="terminal" />}
      </div>
    </main>
  )
}
