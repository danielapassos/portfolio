'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { ArrowDown, RefreshCw } from 'lucide-react'
import { track } from '@/lib/analytics'
import { playCardEntrance, playOpening, playSound, prepareOpening, soundRunning, subscribeSoundOutput } from '@/lib/sounds'
import { IdFront } from './id-front'
import { cardVisit } from './card-edition'
import { CardOptions } from './card-options'
import { play } from '../effects/play'
import type { Effect } from '../effects/catalog'
import type { Collection } from '@/lib/stamp-collection'
import { StampPicker } from '../stamp-picker'
import { VisaPage } from './visa-page'
import { useStickerKit } from './sticker-kit'
import { Powder, type Brush } from './powder'
import { Snowfall } from './snowfall'
import styles from './passport.module.css'

export function Passport({ snow, opening }: { snow: boolean, opening: Effect | null }) {
  const [collection, setCollection] = useState<Collection>('Travel')
  const [reverse, setReverse] = useState(false)
  const [cleared, setCleared] = useState(false)
  const surface = useRef<HTMLButtonElement>(null)
  const visited = useRef(false)
  const { holder, open, setOpen, front, toggle, editor, floating, close } = useStickerKit(surface, reverse)
  const layer = useRef<Brush>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const canFlip = useRef(false)
  const clearHint = useCallback(() => setCleared(true), [])

  useLayoutEffect(() => {
    if (visited.current) return
    visited.current = true
    window.dispatchEvent(new Event(cardVisit))
  }, [])

  useEffect(() => { if (!snow) setCleared(false) }, [snow])

  useEffect(() => {
    if (location.hash && location.hash !== '#id') return
    const card = holder.current
    if (opening && card?.parentElement && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      prepareOpening(opening)
      return play(opening, card.parentElement, card, playOpening)
    }
    const unsubscribe = subscribeSoundOutput(onReady)
    function onReady() {
      if (!soundRunning()) return
      unsubscribe()
      if (surface.current) void playCardEntrance(surface.current)
    }
    onReady()
    return unsubscribe
  }, [holder, opening])

  useEffect(() => {
    function followHash() {
      if (location.hash === '#stickers') {
        setReverse(false)
        setOpen(true)
      } else if (location.hash === '#visas') {
        setOpen(false)
        setReverse(true)
        surface.current?.focus({ preventScroll: true })
      }
    }
    followHash()
    window.addEventListener('hashchange', followHash)
    return () => window.removeEventListener('hashchange', followHash)
  }, [setOpen])

  function point(event: PointerEvent<HTMLDivElement>) {
    if (start.current) {
      const distance = Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y)
      if (distance > 7) canFlip.current = false
    }
    // Keep the foil fixed while the pointer moves between postmarks.
    if (reverse || open) return
    const node = event.currentTarget
    const rect = node.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    if (snow) layer.current?.at(x, y)
    node.style.setProperty('--ry', Math.max(-8, Math.min(8, (x - .5) * 16)) + 'deg')
    node.style.setProperty('--rx', Math.max(-6, Math.min(6, (.5 - y) * 12)) + 'deg')
    node.style.setProperty('--light-x', ((x * 135) - 15) + '%')
    node.style.setProperty('--light-y', ((y * 140) - 22) + '%')
    node.style.setProperty('--band-x', ((1 - x) * 100) + '%')
  }

  function reset(event: PointerEvent<HTMLDivElement>) {
    start.current = null
    layer.current?.lift()
    const css = event.currentTarget.style
    for (const prop of ['--rx', '--ry', '--light-x', '--light-y', '--band-x']) css.removeProperty(prop)
  }

  function flip() {
    playSound('flip', reverse ? .93 : 1)
    layer.current?.lift()
    if (reverse && location.hash === '#visas') history.replaceState(history.state, '', '#id')
    setReverse(value => !value)
    track('id_flipped')
  }

  return (
    <section id="visas" className={styles.stage} aria-label="Dani’s ID" data-editing={open}>
      {snow && <Snowfall />}
      <div ref={holder} className={styles.holder}>
        {!open && !reverse && <CardOptions />}
        <div className={styles.controls}>
          {!reverse && toggle}
          <button type="button" className={styles.flipIcon} aria-label="Flip ID"
            aria-pressed={reverse} onClick={() => {
              if (open) close(false)
              flip()
            }}>
            <RefreshCw size={19} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
        {open && editor}
        <div className={styles.stageButton} onPointerDown={point}
          onPointerDownCapture={() => { canFlip.current = false }}
          onPointerMove={point} onPointerLeave={reset} onPointerCancel={reset}
          onPointerUp={event => {
            start.current = null
            if (event.pointerType !== 'mouse') reset(event)
          }}>
          <button type="button" ref={surface} className={styles.flipSurface}
            onPointerEnter={event => {
              if (!reverse && !open && event.pointerType === 'mouse' && matchMedia('(any-hover: hover)').matches) playSound('foil')
            }}
            onFocus={event => {
              if (!open && !reverse && event.currentTarget.matches(':focus-visible')) playSound('foil')
            }}
            onPointerDown={event => {
              if (!open && !reverse && event.isPrimary && event.pointerType !== 'mouse') playSound('foil')
              event.currentTarget.setPointerCapture(event.pointerId)
              start.current = { x: event.clientX, y: event.clientY }
              canFlip.current = true
            }}
            onClick={event => {
              // Touch browsers can retarget the click to the ID after
              // pointerup has just removed the sticker beneath the finger.
              if (event.detail && !canFlip.current) return
              canFlip.current = false
              if (open) close(false)
              else flip()
            }}
            aria-label={open ? 'Close sticker sheet' : reverse ? 'Show front of Dani Bauer’s ID' : 'Show Dani Bauer’s passport stamps'}
            aria-pressed={reverse} aria-describedby="card-content" />
          <span className={styles.tilt}>
            <span className={styles.turn} data-reverse={reverse}>
              <span className={styles.face} aria-hidden={reverse}>
                <IdFront />
                <span className={styles.gloss}/>
                <span className={styles.stickers}>{front}</span>
                {snow && <Powder kind="card" onClear={clearHint} ref={layer} />}
              </span>
              <span className={[styles.face, styles.back].join(' ')} aria-hidden={!reverse}>
                <VisaPage key={collection} visible={reverse} collection={collection} />
                <span className={styles.gloss}/>
              </span>
            </span>
          </span>
        </div>
        <span id="card-content" className="sr-only" aria-live="polite">
          {reverse
            ? collection + ' stamps. Use the arrow keys to explore and Escape to close the enlargement.'
            : <IdFront description />}
        </span>
        {floating}
        {reverse && (
          <div className={styles.stampControls}>
            <StampPicker value={collection} onChange={setCollection} />
          </div>
        )}
        {snow && !reverse && !cleared && !open && (
          <span className={styles.hint} aria-hidden="true">
            <svg width="47" height="39" viewBox="0 0 47 39" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 32C34 32 24 8 15 20 9 28 27 33 42 4M32 8 43 3 44 14"/>
            </svg>
            Brush off the snow
          </span>
        )}
      </div>
      <a href="#about" className={styles.more} aria-label="Scroll to about Dani"><ArrowDown size={20} strokeWidth={1.55}/></a>
    </section>
  )
}
