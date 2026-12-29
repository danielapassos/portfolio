'use client'

import { Download, ImageDown, ImagePlus, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import Image from 'next/image'
import localFont from 'next/font/local'
import { designs, options, width, type Design } from './designs'
import type { Reading, Ticket } from './ticket'
import styles from './receipt-roll.module.css'

const tape = localFont({
  src: '../../app/fonts/MPlus1Code.woff2', weight: '400', preload: false,
  adjustFontFallback: false, fallback: ['monospace'],
})

const plex = localFont({
  src: '../../app/fonts/IBMPlexMono.woff2', weight: '400', preload: false,
  adjustFontFallback: false, fallback: ['monospace'],
})

const inconsolata = localFont({
  src: '../../app/fonts/Inconsolata.woff2', weight: '200 900', preload: false,
  adjustFontFallback: false, fallback: ['monospace'],
})

const fonts = {
  pocket: tape,
  violet: plex,
  portrait: inconsolata,
}

type Props = { items: Reading[]; fallback: Ticket; children?: ReactNode; initialDesign?: Design }

export function ReceiptRoll({ items, fallback, children, initialDesign = 'pocket' }: Props) {
  const printer = useRef<HTMLDivElement>(null)
  const [localBuilder, setLocalBuilder] = useState(false)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      setLocalBuilder(['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))
    }
  }, [])
  const picker = useRef<HTMLInputElement>(null)
  const [design, setDesign] = useState(initialDesign)
  const [photo, setPhoto] = useState<HTMLCanvasElement>()
  const [message, setMessage] = useState('')
  const [rendered, setRendered] = useState<HTMLCanvasElement>()
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const requestId = useRef(0)
  const group = useId()

  function reprint() {
    setRendered(undefined)
    setRevision(previous => previous + 1)
  }

  function choose(next: Design) {
    requestId.current++
    setBusy(false)
    setMessage('')
    setDesign(next)
    reprint()
  }

  async function addPhoto(file: File) {
    if (process.env.NODE_ENV !== 'development' || !localBuilder) return
    const id = ++requestId.current
    setBusy(true)
    setMessage('')
    try {
      const crop = process.env.NODE_ENV === 'development'
        ? await (await import('./photo-editor')).cropPhoto(file)
        : undefined
      if (id !== requestId.current) return
      setPhoto(crop)
      reprint()
    } catch (e) {
      if (id === requestId.current) setMessage(e instanceof Error ? e.message : 'Couldn’t load this photo.')
    } finally {
      if (id === requestId.current) setBusy(false)
    }
  }

  async function saveLayer() {
    if (process.env.NODE_ENV === 'development' && localBuilder && photo) {
      const { portraitLayer } = await import('./photo-editor')
      save(portraitLayer(photo), 'portrait.png')
    }
  }

  function save(canvas: HTMLCanvasElement | undefined, filename: string) {
    canvas?.toBlob(blob => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.download = filename
      link.href = url
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    })
  }

  useEffect(() => {
    const holder = printer.current
    if (!holder || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return
    let disposed = false
    let release: (() => void) | undefined
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      // Keying the printer keeps an old decode from painting over a new selection.
      import('./paper').then(async ({ mountPaper }) => {
        if (disposed) return
        const stop = await mountPaper(holder, items, design, process.env.NODE_ENV === 'development' ? photo : undefined, canvas => {
          if (!disposed) setRendered(canvas)
        })
        if (disposed) stop?.()
        else release = stop
      }).catch(() => {
        if (!disposed) setMessage('Preview unavailable. The articles are still linked below.')
      })
    }, { rootMargin: '850px 0px' })
    observer.observe(holder)
    return () => {
      disposed = true
      observer.disconnect()
      release?.()
    }
  }, [items, design, photo, revision])

  if (!items.length) return children
  const { order, stamp, serial, bars, total } = fallback
  // Leave the input and drop handlers out of production, including preview deployments.
  const editing = process.env.NODE_ENV === 'development' && localBuilder && design === 'portrait'

  return (
    <div className={styles.scene} id="receipt">
      <section className={styles.desk} aria-label="Reading receipt">
        <div className={styles.tools}>
          <fieldset>
            <legend className="sr-only">Receipt style</legend>
            {options.map(option => (
              <label key={option}>
                <input className="sr-only" type="radio" name={group} value={option}
                  checked={design === option} onChange={() => choose(option)} />
                <span>{designs[option].label}</span>
              </label>
            ))}
          </fieldset>
          <button type="button" aria-label="Save receipt as PNG" title="Save receipt as PNG"
            onClick={() => save(rendered, 'receipt-' + design + '.png')} disabled={!rendered || busy}>
            <Download size={17} strokeWidth={1.6} />
          </button>
        </div>
        {editing && (
          <div className={styles.upload}>
            <input hidden type="file" ref={picker} accept="image/png,image/jpeg,image/webp"
              onChange={event => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void addPhoto(file)
              }} />
            <button type="button" onClick={() => picker.current?.click()} aria-describedby={group + '-hint'}>
              <ImagePlus size={16} strokeWidth={1.6} />
              {busy ? 'Preparing…' : photo ? 'Change photo' : 'Add photo'}
            </button>
            {photo && <>
              <button type="button" title="Save portrait layer" aria-label="Save portrait layer" disabled={busy}
                onClick={saveLayer}>
                <ImageDown size={16} strokeWidth={1.6} />
              </button>
              <button type="button" aria-label="Remove photo" onClick={() => {
                requestId.current++
                setBusy(false)
                setMessage('')
                setPhoto(undefined)
                reprint()
              }}><X size={16} strokeWidth={1.6} /></button>
            </>}
            <span id={group + '-hint'}>Local preview only</span>
          </div>
        )}
        {message && <p role="alert" className={styles.message}>{message}</p>}
        <div key={revision} className={styles.printer + ' ' + fonts[design].className} ref={printer}
          data-design={design} style={{ aspectRatio: width + ' / ' + designs[design].height }}
          onDragOver={editing ? event => event.preventDefault() : undefined}
          onDrop={editing ? event => {
            event.preventDefault()
            const file = event.dataTransfer.files[0]
            if (file) void addPhoto(file)
          } : undefined}>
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
