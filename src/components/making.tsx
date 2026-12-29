'use client'

import Image from 'next/image'
import Link from 'next/link'
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, Menu } from 'lucide-react'
import styles from './making.module.css'

type Project = { title: string; description: string; href?: string; image?: string }

function placement(offset: number) {
  return {
    '--step': offset,
    '--tilt': (offset * 5.7 || -1) + 'deg',
    '--y': 2.2 + offset * offset * 4 + '%',
    '--z': 5 - 2 * Math.abs(offset) + Number(offset > 0),
  } as CSSProperties
}

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Making({ projects }: { projects: Project[] }) {
  const count = projects.length
  const middle = Math.floor(count / 2)
  const covers = projects.every(project => project.image)
  const canFan = count >= 2 && count <= 5 && covers && projects.every(project => project.href)
  const [list, setList] = useState(!canFan)
  const deck = useRef<HTMLOListElement>(null)
  const before = useRef<DOMRect[]>([])
  const position = useRef(middle)
  const firstVisit = useRef(true)

  // On a phone the fan follows native scroll momentum. Only its angle and
  // depth change, so the links and their snap points stay in place.
  function fan() {
    const el = deck.current!
    const range = el.scrollWidth - el.clientWidth
    if (!range || !el.classList.contains(styles.fan)) return
    position.current = el.scrollLeft / range * (el.children.length - 1)
    Array.from(el.children).forEach((card, i) => {
      const delta = Math.min(1.5, Math.max(-1.5, i - position.current))
      const style = (card as HTMLElement).style
      style.setProperty('--lean', (delta * 10 - 1) + 'deg')
      style.setProperty('--drop', Math.abs(delta) * 13 + '%')
      style.setProperty('--layer', String(100 - Math.round(Math.abs(delta) * 50)))
    })
  }

  useLayoutEffect(() => {
    if (list) return
    const el = deck.current!
    function center() {
      el.scrollLeft = Math.round(position.current) / (el.children.length - 1) * (el.scrollWidth - el.clientWidth)
      fan()
    }
    center()
    const observer = new ResizeObserver(center)
    observer.observe(el)
    return () => observer.disconnect()
  }, [list])

  useEffect(() => {
    const el = deck.current!
    if (!firstVisit.current || list || reduce()) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      firstVisit.current = false
      observer.disconnect()
      el.querySelectorAll('li').forEach((card, i) => {
        card.animate([
          { translate: (middle - i) * 34 + '% 15%', opacity: 0, scale: .9 },
          { translate: '0 0', opacity: 1, scale: 1 },
        ], {
          duration: 650, delay: Math.abs(middle - i) * 68,
          fill: 'backwards', easing: 'cubic-bezier(.22,1.1,.36,1)',
        })
      })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [list, middle])

  function switchTo(next: boolean) {
    if (next === list) return
    if (!reduce()) before.current = Array.from(deck.current!.querySelectorAll('img'), img => img.getBoundingClientRect())
    setList(next)
  }

  useLayoutEffect(() => {
    if (!before.current.length) return
    deck.current!.querySelectorAll('img').forEach((img, i) => {
      const a = before.current[i], b = img.getBoundingClientRect()
      const x = a.x - b.x + (a.width - b.width) / 2
      const y = a.y - b.y + (a.height - b.height) / 2
      img.animate([
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + a.width / b.width + ')' },
        { transform: 'none' },
      ], { duration: 420, delay: i * 23, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' })
    })
    before.current = []
  }, [list])

  return (
    <section className={styles.make} id="make" aria-labelledby="make-title">
      <div className={'content-width section-header ' + styles.heading}>
        <h2 id="make-title">What I make</h2>
        {canFan && <div role="group" aria-label="Project view">
          <button aria-pressed={!list} onClick={() => switchTo(false)}>
            <svg width="22" height="20" viewBox="0 0 24 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
              <rect x="2.8" y="4.2" width="10.4" height="14.4" rx="1.7" transform="rotate(-20 8 11)" />
              <rect x="10.3" y="4.2" width="10.4" height="14.4" rx="1.7" fill="var(--paper)" transform="rotate(18 16 11)" />
            </svg>
            Cards
          </button>
          <button aria-pressed={list} onClick={() => switchTo(true)}>
            <Menu size={18} strokeWidth={1.5} aria-hidden="true"/> List
          </button>
        </div>}
      </div>
      <ol className={list ? styles.list : styles.fan} ref={deck} onScroll={fan}>
        {projects.map(({ title, description, image, href }, i) => {
          const offset = i - (count - 1) / 2
          const label = <>
            {covers && image && <Image src={image} alt="" width={621} height={621} unoptimized draggable={false} />}
            <span className={styles.title}>{title}</span>
            {list && <span className={styles.detail}>{description}</span>}
            {list && href && <ArrowUpRight aria-hidden="true" size={16}/>}
          </>
          return (
            <li key={title} data-right={offset > 0} style={list ? undefined : placement(offset)}>
              {href ? <Link className={styles.row} href={href} prefetch={false}>{label}</Link>
                : <div className={styles.row}>{label}</div>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
