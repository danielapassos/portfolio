import { Sticker, X } from 'lucide-react'
import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, RefObject } from 'react'
import { playSound } from '@/lib/sounds'
import { cardRatio, designs, initial, position, restore, sheet } from './sticker-layout'
import type { Placement, StickerId } from './sticker-layout'
import cardStyles from './passport.module.css'
import styles from './stickers.module.css'

const storage = 'danizer-stickers-v1'

function Vinyl({ id }: { id: StickerId }) {
  const { image: [width, height], angle } = designs[id]
  const src = '/images/passport/stickers/' + id + '.webp'
  return (
    <span aria-hidden="true" className={styles.vinyl}
      style={{ '--art': 'url(' + src + ')', rotate: angle + 'deg' } as CSSProperties}>
      <Image src={src} width={width} height={height} alt="" draggable={false} unoptimized loading="eager" />
    </span>
  )
}

type Press = {
  pointer: number; x: number; y: number; moved: boolean; lifted: boolean; timer: number
}

export function useStickerKit(card: RefObject<HTMLButtonElement>, reverse: boolean) {
  const [open, setOpen] = useState(false)
  const [placed, setPlaced] = useState(initial)
  const [held, setHeld] = useState<StickerId | null>(null)
  const press = useRef<Press | null>(null)
  const ghost = useRef<HTMLSpanElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const holder = useRef<HTMLDivElement>(null)
  const tray = useRef<HTMLDivElement>(null)
  const suppressClick = useRef(false)

  useEffect(() => {
    try { setPlaced(restore(localStorage.getItem(storage))) } catch {}
  }, [])

  const cancel = useCallback(() => {
    clearTimeout(press.current?.timer)
    press.current = null
    setHeld(null)
  }, [])

  const close = useCallback((focus = true) => {
    cancel()
    setOpen(false)
    if (location.hash === '#stickers') window.history.replaceState(window.history.state, '', '#id')
    if (focus) requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }, [cancel])

  useEffect(() => {
    if (reverse) cancel()
    function escape(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (press.current) {
        suppressClick.current = true
        cancel()
      } else if (open) close()
    }
    function outside(event: globalThis.PointerEvent) {
      // The flip button above the card must stay put until its click, even
      // when dismissing the sticker sheet changes the landscape layout.
      if (open && !holder.current?.contains(event.target as Node)) close(false)
    }
    window.addEventListener('keydown', escape)
    window.addEventListener('pointerdown', outside)
    window.addEventListener('blur', cancel)
    return () => {
      clearTimeout(press.current?.timer)
      window.removeEventListener('keydown', escape)
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('blur', cancel)
    }
  }, [open, reverse, cancel, close])

  function save(next: Placement[]) {
    setPlaced(next)
    try { localStorage.setItem(storage, JSON.stringify(next)) } catch {}
  }

  function put(mark: Placement) {
    save([...placed.filter(item => item.id !== mark.id), mark])
    playSound('stamp', 1.12)
  }

  function peel(id: StickerId) {
    save(placed.filter(item => item.id !== id))
  }

  function nudge(event: KeyboardEvent<HTMLButtonElement>, mark: Placement) {
    const keys: Record<string, number[]> = {
      ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    }
    if (!Object.hasOwn(keys, event.key)) return
    event.preventDefault()
    const [dx, dy] = keys[event.key]
    const step = event.shiftKey ? 5 : 1
    put(position(mark.id, mark.x + dx * step, mark.y + dy * step * cardRatio))
  }

  // Capture stays on the sticker. The lifted copy can cross the edge of
  // the ID without clipping, flipping the card or triggering a second tap.
  function gestures(id: StickerId, fromCard: boolean) {
    return {
      onContextMenu(event: React.MouseEvent) { event.preventDefault() },
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (!event.isPrimary || event.button !== 0 || press.current) return
        event.stopPropagation()
        event.currentTarget.setPointerCapture(event.pointerId)
        const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
        const x = left + width / 2
        const y = top + height / 2
        suppressClick.current = false
        const start: Press = {
          pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false, lifted: false,
          timer: window.setTimeout(() => {
            if (press.current === start) lift(start, id, x, y)
          }, 300),
        }
        press.current = start
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        const start = press.current
        if (!start || start.pointer !== event.pointerId) return
        event.stopPropagation()
        if (!start.moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6) return
        start.moved = true
        lift(start, id, event.clientX, event.clientY)
      },
      onPointerUp(event: PointerEvent<HTMLButtonElement>) {
        const start = press.current
        if (!start || start.pointer !== event.pointerId) return
        cancel()
        if (!start.lifted) return
        const rect = card.current!.getBoundingClientRect()
        const x = (event.clientX - rect.left) / rect.width * 100
        const y = (event.clientY - rect.top) / rect.height * 100
        if (start.moved && x >= -3 && x <= 103 && y >= -5 && y <= 105) put(position(id, x, y))
        else if (fromCard) peel(id)
        else if (!start.moved) put(position(id))
      },
      onLostPointerCapture: cancel,
      onPointerCancel: cancel,
    }
  }

  function lift(start: Press, id: StickerId, x: number, y: number) {
    if (!start.lifted) {
      clearTimeout(start.timer)
      start.lifted = suppressClick.current = true
      setHeld(id)
      playSound('peel')
    }
    const rect = card.current!.getBoundingClientRect()
    ghost.current!.style.transform = 'translate3d(' + (x - rect.left) + 'px,' + (y - rect.top) + 'px,0) translate(-50%, -50%)'
  }

  // Keep buttons in a stable tab order when a move brings one to the top.
  const front = sheet.map(id => {
    const mark = placed.find(item => item.id === id)
    if (!mark) return null
    return <button key={id} type="button" className={styles.applied}
      style={{ width: designs[id].width + '%', left: mark.x + '%', top: mark.y + '%', zIndex: placed.indexOf(mark) + 1 }}
      data-held={held === id} disabled={reverse}
      aria-label={'Peel off ' + designs[id].name + ' sticker'} aria-describedby="sticker-help"
      {...gestures(id, true)} onKeyDown={event => nudge(event, mark)}
      onClick={event => {
        if (event.detail) return
        playSound('peel')
        peel(id)
        if (open) tray.current?.querySelectorAll('button')[sheet.indexOf(id)]?.focus()
        else trigger.current?.focus({ preventScroll: true })
      }}><Vinyl id={id} /></button>
  })

  const toggle = <button type="button" ref={trigger} className={cardStyles.action}
    aria-label="Stickers" aria-expanded={open} onClick={event => {
      setOpen(true)
      playSound('foil')
      if (!event.detail) requestAnimationFrame(() => tray.current?.querySelector('button')?.focus())
    }}><Sticker size={17} strokeWidth={1.65} /></button>

  const editor = <div ref={tray} className={styles.editor} role="group" aria-label="Sticker sheet">
    {sheet.map(id => {
      const used = placed.some(mark => mark.id === id)
      return <button key={id} className={styles.slot} type="button"
        aria-pressed={used} data-held={held === id} aria-label={designs[id].name}
        {...gestures(id, false)} onClick={event => {
          if (event.detail && suppressClick.current) return
          playSound('peel')
          if (used) peel(id)
          else put(position(id))
        }}><Vinyl id={id} /></button>
    })}
    <button type="button" className={styles.close} aria-label="Close stickers" onClick={() => close()}>
      <X size={17} strokeWidth={1.7} />
    </button>
  </div>

  const floating = <>
    <span id="sticker-help" className="sr-only">
      Hold to peel, drag to move, or use arrow keys to reposition and Enter to peel.
    </span>
    <span ref={ghost} className={styles.floating} aria-hidden="true"
      style={{ width: held ? designs[held].width + '%' : 0 }}>{held && <Vinyl id={held} />}</span>
  </>

  return { holder, open, setOpen, front, toggle, editor, floating, close }
}
