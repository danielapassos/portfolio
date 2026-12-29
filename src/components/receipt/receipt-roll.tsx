'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import Image from 'next/image'
import localFont from 'next/font/local'
import type { Reading, Ticket } from './ticket'
import styles from './receipt-roll.module.css'

const tape = localFont({
  src: '../../app/fonts/MPlus1Code.woff2', weight: '400', preload: false,
  adjustFontFallback: false, fallback: ['monospace'],
})

type Props = { items: Reading[]; fallback: Ticket; children: ReactNode }

export function ReceiptRoll({ items, fallback, children }: Props) {
  const scene = useRef<HTMLDivElement>(null)
  const printer = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = scene.current
    const holder = printer.current
    if (!root || !holder || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return
    let disposed = false
    let release: (() => void) | undefined
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      // The links and the typeset slip work before the optional 3D layer loads.
      import('./paper').then(async ({ mountPaper }) => {
        if (disposed) return
        const cleanup = await mountPaper(holder, items)
        if (disposed) cleanup?.()
        else release = cleanup
      }).catch(() => { /* A failed asset leaves the printed HTML in place. */ })
    }, { rootMargin: '850px 0px' })
    observer.observe(root)
    return () => {
      disposed = true
      observer.disconnect()
      release?.()
    }
  }, [items])

  if (!items.length) return children
  const { order, stamp, serial, bars, total } = fallback

  return (
    <div ref={scene} className={styles.scene} id="receipt">
      <section className={styles.desk} aria-label="Reading receipt">
        <div className={styles.printer + ' ' + tape.className} ref={printer}>
          <div className={styles.slot} aria-hidden="true" />
          <canvas className={styles.sheet} aria-hidden="true" />
          <div className={styles.fallback} aria-hidden="true">
            <Image unoptimized src="/images/receipts/pocket.webp" width={962} height={1635}
              draggable={false} alt="" onError={event => { event.currentTarget.hidden = true }} />
            <div className={styles.stamp}>Receipt   #{order}<br />{stamp}</div>
            <div className={styles.columns}><span>Article</span><span>Posted</span><span>Min</span></div>
            <div className={styles.totals}>
              <div>Articles <span>{items.length}</span></div>
              <div>Total time <span>{total} min</span></div>
            </div>
            <div className={styles.address}>Dani Bauer<br />San Francisco, CA</div>
            <div className={styles.thanks}>Thank you for reading.<br />See you next time!</div>
            <div className={styles.code}>
              danizer.es
              <svg viewBox={`0 0 ${bars.length} 1`} preserveAspectRatio="none">
                <path fill="currentColor" d={Array.from(bars.matchAll(/1+/g),
                  run => `M${run.index} 0h${run[0].length}v1H${run.index}Z`).join('')} />
              </svg>
              <span>{serial}</span>
            </div>
          </div>
          <ol className={styles.list} aria-label={`Articles, ${total} min total`}>
            {items.map(item => (
              <li key={item.href}>
                <a href={item.href} draggable={false} aria-label={`${item.title}, ${item.minutes} min read`}>
                  <span>{item.short}</span>
                  <span>{item.posted}</span>
                  <span>{item.minutes}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>
      {children}
    </div>
  )
}
