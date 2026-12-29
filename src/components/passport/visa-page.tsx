import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { playSound } from '@/lib/sounds'
import { albums, stampName, type Collection, type Postmark } from '@/lib/stamp-collection'
import { placement, TravelStamp } from './stamps'
import styles from './passport.module.css'

function nearestInRow(stamps: Postmark[], index: number, direction: number) {
  const { sheet, x } = stamps[index]
  let nearest = index
  let distance = Infinity
  stamps.forEach((stamp, i) => {
    if (stamp.sheet !== sheet + direction) return
    const gap = Math.abs(stamp.x - x)
    if (gap < distance) {
      distance = gap
      nearest = i
    }
  })
  return nearest
}

export function VisaPage({ visible, collection }: { visible: boolean; collection: Collection }) {
  const stamps = albums[collection]
  const grid = useRef<HTMLSpanElement>(null)
  const pointer = useRef('')
  const [active, setActive] = useState<number | null>(null)
  const [tabStop, setTabStop] = useState(0)

  const pending = useRef<{ timer: number; index: number | null; x: number; y: number }>()
  const positions = useMemo(() => placement(stamps, active), [stamps, active])

  useEffect(() => {
    if (visible && active !== null) playSound('stamp', .95 + (active % 5) * .025)
  }, [active, visible])

  function stopHover() {
    window.clearTimeout(pending.current?.timer)
    pending.current = undefined
  }

  // Let the pointer cross neighbouring prints without making a moving target
  // of the one it's headed for. Slow movement still opens each print in turn.
  function hover(index: number | null, x: number, y: number) {
    const last = pending.current
    if (last?.index === index && (index === null || Math.hypot(last.x - x, last.y - y) < 10)) return
    stopHover()
    if (index === active) return
    const timer = window.setTimeout(() => {
      pending.current = undefined
      setActive(index)
    }, index === null ? 175 : 48)
    pending.current = { timer, index, x, y }
  }

  useEffect(() => {
    if (!visible) {
      setActive(null)
      return
    }
    function dismiss(event: PointerEvent) {
      stopHover()
      if (!grid.current?.contains(event.target as Node)) setActive(null)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        stopHover()
        setActive(null)
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      stopHover()
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [visible])

  function navigate(event: ReactKeyboardEvent<HTMLButtonElement>, index: number) {
    const last = stamps.length - 1
    const next: Record<string, number> = {
      ArrowRight: index + 1, ArrowLeft: index - 1,
      ArrowDown: nearestInRow(stamps, index, 1), ArrowUp: nearestInRow(stamps, index, -1),
      Home: 0, End: last,
    }
    if (!(event.key in next)) return
    event.preventDefault()
    const destination = Math.max(0, Math.min(last, next[event.key]))
    grid.current?.querySelectorAll('button')[destination]?.focus({ preventScroll: true })
    setActive(destination)
  }

  return (
    <>
      <span className={styles.visaHeading}>
        <span>{collection === 'Travel' ? 'Visas' : collection}</span>
        <span>{active !== null && stampName(stamps[active].code)}</span>
      </span>
      <span ref={grid} className={styles.grid} role="toolbar" aria-label="Passport stamps"
        onBlur={event => {
          // Keep the group in place between pointerdown and click on the next stamp.
          stopHover()
          if (!event.currentTarget.contains(event.relatedTarget)) setActive(null)
        }}
        onPointerLeave={event => {
          if (event.pointerType === 'mouse') {
            stopHover()
            setActive(null)
          }
        }}
        onPointerMove={event => {
          if (event.pointerType !== 'mouse' || event.target !== event.currentTarget) return
          hover(null, event.clientX, event.clientY)
        }}
        onPointerDown={event => {
          if (event.target === event.currentTarget) setActive(null)
        }}>
        {stamps.map((mark, i) => (
          <button className={styles.travelStamp} key={mark.code} type="button" disabled={!visible}
            data-shape={mark.shape} style={positions[i]}
            tabIndex={tabStop === i ? 0 : -1} aria-label={stampName(mark.code)} aria-pressed={active === i}
            onPointerDown={event => { pointer.current = event.pointerType }}
            onPointerMove={event => {
              if (event.pointerType === 'mouse') hover(i, event.clientX, event.clientY)
            }}
            onFocus={event => {
              stopHover()
              setTabStop(i)
              if (event.currentTarget.matches(':focus-visible')) setActive(i)
            }}
            onKeyDown={event => navigate(event, i)}
            onClick={event => {
              setTabStop(i)
              // WebKit may label the click following a touch as a mouse click.
              if (event.detail && pointer.current === 'mouse') setActive(i)
              else setActive(current => current === i ? null : i)
            }}>
            <TravelStamp mark={mark} />
          </button>
        ))}
      </span>
    </>
  )
}
