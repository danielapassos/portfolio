import { Fragment } from 'react'
import { ArrowDown } from 'lucide-react'
import stages from '@/content/funnel.json'
import styles from './developer-funnel.module.css'

// Each layer has its own hit row. The curved edges can overlap visually
// without moving the labels or the touch targets when a layer lifts.
function Layer({ index }: { index: number }) {
  const key = 'glass-' + index
  const r = 120 - index * 21
  const base = r - 17
  const top = 15 - 1.75 * index
  const bottom = 40 + 2.4 * index
  const ry = 14 - 2.1 * index
  const by = ry - 2
  const wall = `M${-r} ${top} a${r} ${ry} 0 0 0 ${2 * r} 0 L${base} ${bottom} a${base} ${by} 0 0 1 ${-2 * base} 0 Z`

  // Project fine flutes onto the front half of each tapered surface.
  const length = Math.round(r * .68)
  const lines = Array.from({ length }, (_, i) => {
    const angle = Math.PI * (i + .5) / length
    const x = Math.cos(angle), y = Math.sin(angle)
    return 'M' + (r * x).toFixed(1) + ' ' + (top + ry * y).toFixed(1) +
      'L' + (base * x).toFixed(1) + ' ' + (bottom + by * y).toFixed(1)
  }).join('')

  return (
    <svg className={styles.layer} viewBox="0 0 326 56" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={key + '-wall'}>
          <stop stopColor="var(--edge)" />
          <stop offset=".09" stopColor="var(--tint)" />
          <stop offset=".26" stopColor="var(--tone)" />
          <stop offset=".51" stopColor="var(--edge)" />
          <stop offset=".8" stopColor="var(--tone)" />
          <stop offset=".94" stopColor="var(--tint)" />
          <stop offset="1" stopColor="var(--edge)" />
        </linearGradient>
        <linearGradient id={key + '-rim'} x2=".23" y2="1">
          <stop stopColor="var(--edge)" />
          <stop offset=".42" stopColor="var(--tone)" />
          <stop offset="1" stopColor="var(--tint)" />
        </linearGradient>
        <linearGradient id={key + '-shine'} x2="0" y2="1">
          <stop stopColor="white" stopOpacity=".53" />
          <stop offset=".35" stopColor="white" stopOpacity="0" />
          <stop offset=".85" stopColor="var(--edge)" stopOpacity=".45" />
          <stop offset="1" stopColor="var(--tint)" stopOpacity=".8" />
        </linearGradient>
      </defs>
      <path d={'M' + (140 + r) + ' 28H317'} className={styles.line} stroke="currentColor"
        strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
      <g transform="translate(140 0)">
        <g className={styles.glass}>
          <ellipse cy={bottom} rx={base} ry={by} fill="var(--edge)" />
          <path d={wall} fill={'url(#' + key + '-wall)'} />
          <path d={wall} fill={'url(#' + key + '-shine)'} />
          <path d={lines} stroke="white" strokeWidth=".8" opacity=".32" />
          <ellipse cy={top} rx={r} ry={ry} fill={'url(#' + key + '-rim)'} stroke="var(--tint)" strokeWidth="1.3" />
          <ellipse cy={top} rx={r - 5} ry={ry - 1.5} stroke="white" opacity=".45" strokeWidth=".8" />
        </g>
      </g>
    </svg>
  )
}

export function DeveloperFunnel() {
  return (
    <figure id="funnel" className={styles.figure} aria-label="The five stages of a developer funnel">
      <figcaption className={styles.caption}>
        <span>Trying an email API</span>
        <span>Choose a stage</span>
      </figcaption>
      <fieldset className={styles.funnel}>
        <legend className="sr-only">Follow one developer through the funnel</legend>
        {stages.map(({ id, label, example, signal, heading }, index) => (
          <Fragment key={id}>
            <input className={'sr-only ' + styles.radio} type="radio" name="funnel-stage"
              id={'choose-' + id} defaultChecked={index === 0} aria-describedby={'example-' + id} />
            <label className={styles.stage} htmlFor={'choose-' + id}>
              <Layer index={index} />
              <span>{label}</span>
            </label>
            <div className={styles.panel}>
              <div id={'example-' + id} className={styles.explanation}>
                <p>{example}</p>
                <p><span>Track</span> {signal}</p>
              </div>
              <a href={'#' + id} aria-label={'Read ' + heading}>
                Read section <ArrowDown size={14} aria-hidden="true" />
              </a>
            </div>
          </Fragment>
        ))}
      </fieldset>
    </figure>
  )
}
