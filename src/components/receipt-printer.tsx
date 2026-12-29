import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type receipts from '@/content/receipts.json'
import styles from './receipt-printer.module.css'

export type Receipt = typeof receipts[number]
const printDate = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC',
})

function Slip({ item, current }: { item: Receipt; current: boolean }) {
  const [paper, setPaper] = useState<'loading' | 'ready' | 'missing'>('loading')
  const [art, setArt] = useState<'loading' | 'ready' | 'missing'>('loading')
  const date = printDate.format(new Date(item.date))
  const ready = paper !== 'loading' && art !== 'loading'

  return (
    <a href={current ? item.href : undefined} aria-hidden={!current}
      aria-label={`Try it — ${item.title}, shipped ${date}, commit ${item.commit}`}
      className={styles.receipt} data-current={current && ready} data-paper={paper}>
      <Image unoptimized loading="eager" src="/images/receipts/paper.avif" alt="" width={848} height={1462}
        className={styles.paper} draggable={false} onLoad={() => setPaper('ready')} onError={() => setPaper('missing')} />
      <span className={styles.ink}>
        <span className={styles.brand}>DANIZER.ES</span>
        <span className={styles.details}>
          <time dateTime={item.date}>{date}</time>
          <span>{item.commit}</span>
        </span>
        {art !== 'missing' && (
          <Image unoptimized loading="eager" src={`/images/receipts/${item.art}.avif`} alt="" width={600} height={600}
            className={styles.art} draggable={false} onLoad={() => setArt('ready')} onError={() => setArt('missing')} />
        )}
        <span className={styles.title}>{item.title}</span>
        <span className={styles.action}>
          Try it <ArrowUpRight size={17} strokeWidth={2.4} aria-hidden="true" />
        </span>
      </span>
    </a>
  )
}

type Props = { items: Receipt[]; active: Receipt | null }

export function ReceiptPrinter({ items, active }: Props) {
  const printer = useRef<HTMLDivElement>(null)
  const stack = useRef<HTMLDivElement>(null)
  const [nearby, setNearby] = useState(false)
  const open = !!active

  // The closed slot clips every image. Native lazy loading alone waits
  // until the ticket is already moving, leaving the paper blank mid-print.
  useEffect(() => {
    if (!printer.current || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setNearby(true)
      observer.disconnect()
    }, { rootMargin: '600px 0px' })
    observer.observe(printer.current)
    return () => observer.disconnect()
  }, [])

  // The graph can be near the bottom when someone taps it. Expose just
  // enough of the roll to see the link, keeping the controls in reach.
  useEffect(() => {
    if (!open || !stack.current) return
    const { top, bottom } = stack.current.getBoundingClientRect()
    const hidden = bottom + 20 - window.innerHeight
    if (hidden > 0 && top > 62) window.scrollBy({ top: Math.min(hidden, top - 62) })
  }, [open])

  return (
    <div ref={printer} id="receipts" className={styles.printer} data-open={open}>
      <div className={styles.slot}>
        <div ref={stack} className={styles.stack}>
          {(nearby || active) && items.map(item => <Slip key={item.date} item={item} current={active === item} />)}
        </div>
      </div>
    </div>
  )
}
