'use client'

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import {
  ChevronLeft, ChevronRight, Download, Minus, Plus, Redo2, RotateCcw,
  RotateCw, Shuffle, Trash2, Undo2,
} from 'lucide-react'
import { StampPicker } from '../stamp-picker'
import { stampName, type Collection } from '@/lib/stamp-collection'
import { type Artwork, prepare, saveCard, write } from './artwork'
import {
  addStamp, type Card, type Field, fit, height, initial, ratio, shuffled,
  type Stamp, trays, width,
} from './card'
import styles from './postcard-studio.module.css'

function Print({ art, code }: { art: Artwork; code: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const source = art.stamp(code)
    canvas.width = source.width
    canvas.height = source.height
    canvas.getContext('2d')!.drawImage(source, 0, 0)
  }, [art, code])
  return <canvas ref={ref} aria-hidden="true" />
}

function Inscription({ field, text, onSave }: { field: Field; text: string; onSave: (value: string) => void }) {
  const [editing, setEditing] = useState(false)
  const cancel = useRef(false)
  const control = useRef<HTMLButtonElement>(null)
  const label = field === 'message' ? 'message' : 'recipient'
  if (!editing) {
    return (
      <button className={styles[field]} ref={control} onClick={() => setEditing(true)}
        aria-label={`Edit ${label}${text ? ', ' + text : ''}`}>
        {!text && (field === 'message' ? 'Write a note' : 'Add a name')}
      </button>
    )
  }
  return (
    <textarea className={styles[field]} aria-label={label} autoFocus defaultValue={text}
      onFocus={e => { cancel.current = false; e.target.select() }}
      rows={3} maxLength={field === 'message' ? 96 : 72}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing) return
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
          cancel.current = e.key === 'Escape'
          e.currentTarget.blur()
          requestAnimationFrame(() => control.current?.focus({ preventScroll: true }))
        }
      }}
      onBlur={e => {
        const lines = e.target.value.trim().split('\n')
        const limit = field === 'message' ? 6 : 3
        const value = lines.slice(0, limit - 1).concat(lines.slice(limit - 1).join(' ')).join('\n')
        if (!cancel.current && text !== value) onSave(value)
        setEditing(false)
      }} />
  )
}

type Drag = {
  pointer: number; stamp: Stamp; x: number; y: number; creating: boolean; moved: boolean
}
const icon = { size: 19, strokeWidth: 1.65, 'aria-hidden': true }

export function PostcardStudio() {
  const paper = useRef<HTMLCanvasElement>(null)
  const gesture = useRef<Drag | null>(null)
  const nextId = useRef(3)
  const [art, setArt] = useState<Artwork | null>(null)
  const [error, setError] = useState(false)
  const [history, setHistory] = useState({ cards: [initial], index: 0 })
  const [selected, select] = useState<number | null>(null)
  const [dragged, drag] = useState<Stamp | null>(null)
  const [start, setStart] = useState(0)
  const [collection, setCollection] = useState<Collection>('Travel')
  const [loaded, setLoaded] = useState('')
  const [failed, setFailed] = useState(false)
  const [columns, setColumns] = useState(7)
  const [notice, announce] = useState('')
  const card = history.cards[history.index]
  const active = card.stamps.find(s => s.id === selected)
  const stamps = dragged ? [...card.stamps.filter(s => s.id !== dragged.id), dragged] : card.stamps
  const tray = trays[collection]
  const count = collection === 'Travel' ? columns : 6
  const trayKey = collection + start
  const ready = collection === 'Travel' || loaded === trayKey
  const stampsOnTray = tray.slice(start, start + count)
  const last = Math.floor((tray.length - 1) / count) * count

  useEffect(() => {
    let current = true
    prepare(paper.current!).then(assets => {
      if (current) setArt(assets)
    }).catch(() => { if (current) setError(true) })
    return () => { current = false }
  }, [])

  useEffect(() => {
    const query = matchMedia('(max-width: 680px)')
    const resize = () => { setColumns(query.matches ? 8 : 7); setStart(0) }
    resize()
    query.addEventListener('change', resize)
    return () => query.removeEventListener('change', resize)
  }, [])

  useEffect(() => {
    if (art) write(paper.current!.getContext('2d')!, art, card.message, card.recipient)
  }, [art, card.message, card.recipient])

  useEffect(() => {
    if (!art || ready || failed) return
    let current = true
    art.preload(tray.slice(start, start + count))
      .then(() => { if (current) setLoaded(trayKey) })
      .catch(() => { if (current) setFailed(true) })
    return () => { current = false }
  }, [art, count, failed, ready, start, tray, trayKey])

  function changeTray(next: Collection, index: number) {
    setCollection(next)
    setStart(index)
    setFailed(false)
  }

  function commit(edits: Partial<Card>) {
    setHistory(prev => {
      const cards = prev.cards.slice(Math.max(0, prev.index - 59), prev.index + 1)
      cards.push({ ...prev.cards[prev.index], ...edits })
      return { cards, index: cards.length - 1 }
    })
  }

  function change(delta: number) {
    gesture.current = null
    drag(null)
    select(null)
    setHistory(prev => ({
      ...prev, index: Math.min(prev.cards.length - 1, Math.max(0, prev.index + delta)),
    }))
  }

  function place(stamp: Stamp) {
    commit({ stamps: [...card.stamps.filter(s => s.id !== stamp.id), fit(stamp)] })
    select(stamp.id)
    announce(stampName(stamp.code) + ' stamp placed')
  }

  function remove(stamp: Stamp) {
    commit({ stamps: card.stamps.filter(s => s.id !== stamp.id) })
    select(null)
    announce(stampName(stamp.code) + ' stamp removed')
  }

  function position(e: PointerEvent) {
    const box = paper.current!.getBoundingClientRect()
    return { x: (e.clientX - box.left) * width / box.width, y: (e.clientY - box.top) * height / box.height }
  }

  function begin(e: PointerEvent<HTMLButtonElement>, stamp: Stamp, creating = false) {
    if (!e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = { ...position(e), pointer: e.pointerId, stamp, creating, moved: false }
    if (!creating) select(stamp.id)
  }

  function move(e: PointerEvent) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId) return
    const { x, y } = position(e)
    if (!g.moved && Math.hypot(x - g.x, y - g.y) < 8) return
    g.moved = true
    drag(fit({
      ...g.stamp,
      x: g.creating ? x : g.stamp.x + x - g.x,
      y: g.creating ? y : g.stamp.y + y - g.y,
    }))
  }

  function finish(e: PointerEvent) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId) return
    const { x, y } = position(e)
    if (e.type === 'pointerup') {
      if (!g.moved && g.creating) place(g.stamp)
      if (dragged && (!g.creating || (x >= 0 && x <= width && y >= 0 && y <= height))) place(dragged)
    }
    gesture.current = null
    drag(null)
  }

  function key(e: KeyboardEvent, stamp: Stamp) {
    const step = e.shiftKey ? 36 : 10
    const direction: Record<string, Partial<Stamp>> = {
      ArrowUp: { y: stamp.y - step }, ArrowDown: { y: stamp.y + step },
      ArrowLeft: { x: stamp.x - step }, ArrowRight: { x: stamp.x + step },
      '[': { angle: stamp.angle - 10 }, ']': { angle: stamp.angle + 10 },
      '+': { size: stamp.size + 28 }, '-': { size: stamp.size - 28 },
    }
    if (e.key in direction) {
      e.preventDefault()
      place({ ...stamp, ...direction[e.key] })
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      remove(stamp)
    }
  }

  return (
    <main className={styles.studio} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish}
      onKeyDown={e => {
        if (e.target instanceof HTMLTextAreaElement) return
        if (e.key === 'Escape') { gesture.current = null; drag(null); select(null) }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault()
          change(e.shiftKey ? 1 : -1)
        }
      }}>
      <div className={styles.heading}>
        <h1>Postcard Studio</h1>
        <button disabled={!art || !card.stamps.length} onClick={() => {
          select(null)
          commit({ stamps: shuffled(card.stamps) })
        }}><Shuffle {...icon} /> Shuffle</button>
        <button className={styles.download} disabled={!art} onClick={() => {
          if (art) { saveCard(art, card); announce('Postcard PNG ready') }
        }}><Download {...icon} /> Save PNG</button>
      </div>
      <div className={styles.card} aria-busy={!art && !error} onPointerDown={e => {
        if (!(e.target as Element).closest('[data-stamp]')) select(null)
      }}>
        <canvas ref={paper} className={styles.paper} width={width} height={height} aria-hidden="true" />
        {art && (
          <>
            <Inscription field="message" text={card.message} onSave={message => commit({ message })} />
            <Inscription field="recipient" text={card.recipient} onSave={recipient => commit({ recipient })} />
            {stamps.map((s, i) => (
              <button key={s.id} className={styles.stamp} aria-label={stampName(s.code) + ' stamp'}
                data-stamp={s.code} aria-pressed={selected === s.id} aria-describedby="stamp-keys"
                data-moving={dragged?.id === s.id}
                style={{
                  '--x': s.x / width * 100 + '%', '--y': s.y / height * 100 + '%',
                  '--w': s.size / width * 100 + '%', '--angle': s.angle + 'deg',
                  '--delay': s.id < 3 ? 50 + i * 83 + 'ms' : '0ms', aspectRatio: ratio(s.code),
                } as CSSProperties}
                onPointerDown={e => begin(e, s)} onClick={() => select(s.id)}
                onFocus={e => { if (e.currentTarget.matches(':focus-visible')) select(s.id) }}
                onKeyDown={e => key(e, s)}>
                <Print art={art} code={s.code} />
              </button>
            ))}
          </>
        )}
        {error && <p role="alert">The artwork couldn’t load. <button onClick={() => location.reload()}>Try again</button></p>}
      </div>
      <div className={styles.controls}>
        <button title="Undo" aria-label="Undo" disabled={!history.index} onClick={() => change(-1)}><Undo2 {...icon} /></button>
        <button title="Redo" aria-label="Redo" disabled={history.index === history.cards.length - 1} onClick={() => change(1)}><Redo2 {...icon} /></button>
        {active && (
          <div role="group" aria-label={stampName(active.code) + ' stamp controls'}>
            <button title="Smaller" aria-label="Smaller" disabled={active.size <= 140} onClick={() => place({ ...active, size: active.size - 36 })}><Minus {...icon} /></button>
            <button title="Larger" aria-label="Larger" disabled={active.size >= 510} onClick={() => place({ ...active, size: active.size + 36 })}><Plus {...icon} /></button>
            <button title="Rotate left" aria-label="Rotate left" onClick={() => place({ ...active, angle: active.angle - 15 })}><RotateCcw {...icon} /></button>
            <button title="Rotate right" aria-label="Rotate right" onClick={() => place({ ...active, angle: active.angle + 15 })}><RotateCw {...icon} /></button>
            <button title="Remove stamp" aria-label="Remove stamp" onClick={() => remove(active)}><Trash2 {...icon} /></button>
          </div>
        )}
        <button className={styles.reset} onClick={() => { select(null); commit(initial); changeTray('Travel', 0) }}>
          <RotateCcw {...icon} /> Reset
        </button>
      </div>
      <StampPicker value={collection} onChange={name => changeTray(name, 0)} />
      <div className={styles.tray} aria-label="Stamps" role="group" aria-busy={!ready && !failed}>
        <button aria-label="Previous stamps" onClick={() => changeTray(collection, start === 0 ? last : start - count)}>
          <ChevronLeft size={32} strokeWidth={1.3} />
        </button>
        <div className={styles.collection} data-count={count}>
          {!ready && (failed
            ? <button onClick={() => setFailed(false)}>Retry loading stamps</button>
            : <span role="status">Loading stamps…</span>)}
          {art && ready && stampsOnTray.map((code, i) => (
            <button key={code} className={styles.sample} title={stampName(code)} aria-label={'Add ' + stampName(code)}
              style={{ '--delay': i * 41 + 'ms', '--angle': [-4, 5, -2, 4, -5, 3, -4, 2][i] + 'deg' } as CSSProperties}
              onPointerDown={e => begin(e, addStamp(card.stamps, code, nextId.current++), true)}
              onClick={e => { if (!e.detail) place(addStamp(card.stamps, code, nextId.current++)) }}>
              <Print art={art} code={code} />
            </button>
          ))}
        </div>
        <button aria-label="Next stamps" onClick={() => changeTray(collection, start === last ? 0 : start + count)}>
          <ChevronRight size={32} strokeWidth={1.3} />
        </button>
      </div>
      <p className={styles.hint}>Tap a stamp to add it. Drag to move it. <span>Click the handwriting to edit.</span></p>
      <span id="stamp-keys" className="sr-only">Arrow keys move the stamp. Use brackets to rotate, plus or minus to resize, and Delete to remove it.</span>
      <span role="status" className="sr-only">{notice}</span>
    </main>
  )
}
