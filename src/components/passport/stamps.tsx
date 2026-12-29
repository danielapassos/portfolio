import type { CSSProperties } from 'react'
import { fullWidth, spread } from './stamp-layout'
import type { Postmark } from '@/lib/stamp-collection'
import styles from './passport.module.css'

const cardUnits = (value: number) => `${100 * value / 518}cqw`

// Build the destination only when that stamp is first explored. CSS handles
// motion between the poses, including a change of direction in mid-flight.
export function placement(stamps: Postmark[], active: number | null) {
  const prints = active === null ? stamps.map(mark => ({ ...mark, delay: 0 })) : spread(stamps, active)
  return prints.map(({ shape, x, y, angle, width, delay }, i) => ({
    '--x': cardUnits(x),
    '--y': cardUnits(y),
    '--width': cardUnits(fullWidth(shape)),
    '--scale': width / fullWidth(shape),
    '--angle': `${angle}deg`,
    '--lag': `${delay}ms`,
    '--arrival': `${i * 14 + (i % 3) * 19}ms`,
  } as CSSProperties))
}

export function TravelStamp({ mark }: { mark: Postmark }) {
  if ('src' in mark) {
    const image = 'url(' + mark.src + ')'
    return (
      <span className={styles.seal} aria-hidden="true">
        <span className={styles.print}
          style={{ '--thumb': image, '--detail': image, backgroundSize: '100% 100%' } as CSSProperties} />
      </span>
    )
  }
  // Background positions are percentages of the space left after scaling.
  const [x, y, w, h] = mark.crop
  const width = 1536
  const height = 1024
  const source = `/images/passport/postmarks-${mark.sheet}`
  const print = {
    '--thumb': `url(${source}-small.avif)`,
    '--detail': `url(${source}.avif)`,
    backgroundSize: `${100 * width / w}% ${100 * height / h}%`,
    backgroundPosition: `${100 * x / (width - w)}% ${100 * y / (height - h)}%`,
  } as CSSProperties
  return (
    <span className={styles.seal} aria-hidden="true">
      {mark.code}
      <span className={styles.print} style={print} />
    </span>
  )
}
