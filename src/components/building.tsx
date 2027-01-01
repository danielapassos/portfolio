'use client'

import { useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react'
import releases from '@/content/receipts.json'
import { track } from '@/lib/analytics'
import { playSound } from '@/lib/sounds'
import { calendarEnd, type Calendar } from '@/lib/parse-calendar'
import { ReceiptPrinter, type Receipt } from './receipt-printer'
import styles from './building.module.css'

const day = 86400000
const fullDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

export function Building({ data, profile, terminal = false }: { data: Calendar; profile: string; terminal?: boolean }) {
  const [selected, setSelected] = useState<number | null>(null)
  const [printed, setPrinted] = useState<Receipt | null>(null)
  const chart = useRef<HTMLDivElement>(null)
  const { start, levels, counts } = data
  const columns = Math.ceil(counts.length / 7)
  const last = counts.length - 1
  const end = calendarEnd(data)
  const total = counts.reduce((sum, count) => sum + count, 0)
  const date = (index: number) => Date.parse(start) + day * index
  // Match the rolling calendar by UTC day, never by a fixed row or column.
  const byDay = useMemo(() => {
    const map = new Map<number, Receipt>()
    if (terminal) return map
    for (const release of releases) {
      const index = (Date.parse(release.date) - Date.parse(start)) / day
      if (index >= 0 && index <= last) map.set(index, release)
    }
    return map
  }, [start, last, terminal])
  const receipts = Array.from(byDay.values())
  const hovered = selected === null ? null : byDay.get(selected)
  const tip = (index: number) => {
    const count = counts[index]
    const label = count + (count === 1 ? ' contribution' : ' contributions')
    return terminal ? label : label + ' on ' + fullDate.format(date(index))
  }

  function hit(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const col = Math.floor((event.clientX - rect.left) / rect.width * columns)
    const row = Math.floor((event.clientY - rect.top) / rect.height * 7)
    const index = col * 7 + row
    return col < 0 || row < 0 || row > 6 || index > last ? null : index
  }

  function select(index: number | null) {
    if (index === selected) return
    if (index !== null) playSound('tick', .88 + levels[index] * .065)
    setSelected(index)
  }

  function show(item: Receipt | null, keepSelection = false) {
    if (!keepSelection) setSelected(null)
    if (item && item !== printed) track('receipt_printed')
    setPrinted(item === printed ? null : item)
  }

  function browse(direction: number) {
    const position = printed ? receipts.indexOf(printed) : 0
    show(receipts[(position + direction + receipts.length) % receipts.length])
  }

  function close() {
    show(null)
    chart.current?.focus({ preventScroll: true })
  }

  function keyDown(event: KeyboardEvent) {
    const current = selected ?? last
    const actions: Record<string, number> = {
      ArrowLeft: current - 7, ArrowRight: current + 7,
      ArrowUp: current - 1, ArrowDown: current + 1,
      Home: 0, End: last,
    }
    if (event.key === 'Enter' || event.key === ' ') {
      const item = byDay.get(current)
      if (item) {
        event.preventDefault()
        show(item, true)
      }
    } else if (event.key in actions) {
      event.preventDefault()
      select(Math.max(0, Math.min(actions[event.key], last)))
    }
  }

  const grid = (
    <div ref={chart} className={styles.chart} role="slider" aria-label="Daily GitHub contributions"
      aria-valuemin={0} aria-valuemax={last} aria-valuenow={selected ?? last}
      aria-valuetext={tip(selected ?? last) + (hovered ? `. ${hovered.title}. Enter toggles receipt.` : '')}
      tabIndex={0} data-marked={!!hovered}
      style={{ gridTemplateColumns: 'repeat(' + columns + ', minmax(0, 1fr))' }}
      onPointerMove={event => select(hit(event))}
      onPointerDown={event => select(hit(event))}
      onClick={event => {
        const index = hit(event)
        const item = index === null ? null : byDay.get(index)
        if (item) show(item)
      }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') setSelected(null) }}
      onBlur={() => setSelected(null)}
      onFocus={() => setSelected(index => index ?? last)}
      onKeyDown={keyDown}>
      {levels.map((level, index) => (
        <span className={styles.cell} aria-hidden="true" key={index}
          data-level={level} data-active={selected === index}
          data-printed={printed && printed === byDay.get(index) ? '' : undefined} />
      ))}
      {!terminal && selected !== null && (
        <span aria-hidden="true" className={styles.tip} style={{
          left: ((Math.floor(selected / 7) + .5) / columns * 100) + '%',
          top: ((selected % 7) + .5) / 7 * 100 + '%',
        }}>
          {tip(selected)}
          {hovered && <span>{hovered.title} · {printed === hovered ? 'Close' : 'Print'} receipt</span>}
        </span>
      )}
    </div>
  )
  const caption = selected !== null ? tip(selected) : total.toLocaleString('en-US') + ' contributions'
  if (terminal) return (
    <figure className={styles.terminal}>
      {grid}
      <figcaption>
        <span>{caption}</span>
        <a href={profile} target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)">GitHub</a>
      </figcaption>
    </figure>
  )

  return (
    <section id="building" className={`content-width section ${styles.building}`} aria-labelledby="building-title"
      onKeyDown={event => {
        if (event.key !== 'Escape') return
        if (printed) close()
        else setSelected(null)
      }}>
      <div className="section-header">
        <h2 id="building-title">Building</h2>
        <a className="small-link" href={profile} target="_blank" rel="noopener noreferrer"
          aria-label="GitHub (opens in a new tab)">GitHub <ArrowUpRight size={14}/></a>
      </div>
      {grid}
      <div className={styles.caption} data-reading={selected !== null || !!printed}>
        <span>{caption}</span>
        {printed && (
          <div className={styles.controls} role="group" aria-label="Shipping receipts"
            onKeyDown={event => {
              if (receipts.length < 2) return
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault()
                browse(event.key === 'ArrowLeft' ? 1 : -1)
              }
            }}>
            {receipts.length > 1 && (
              <button onClick={() => browse(1)} aria-label="Previous receipt" title="Previous receipt">
                <ChevronLeft size={16} />
              </button>
            )}
            <button type="button" aria-controls="receipts" aria-label="Close receipt" title="Close receipt" onClick={close}>
              <X size={14} />
            </button>
            {receipts.length > 1 && (
              <button onClick={() => browse(-1)} aria-label="Next receipt" title="Next receipt">
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        )}
        <span title={fullDate.format(date(0)) + ' – ' + fullDate.format(end)}>
          {data.snapshot && 'Saved '}<span className={styles.prefix}>{data.snapshot ? 'through ' : 'Through '}</span>
          <time dateTime={new Date(end).toISOString().slice(0, 10)}>{fullDate.format(end)}</time>
        </span>
      </div>
      <span className="sr-only" role="status">
        {printed && `${printed.title} receipt, ${fullDate.format(new Date(printed.date))}.`}
      </span>
      <ReceiptPrinter items={receipts} active={printed} />
    </section>
  )
}
