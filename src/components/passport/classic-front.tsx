import { Portrait } from './portrait'
import { Flower } from '../wordmark'
import styles from './classic-front.module.css'

const fields = [
  ['Name', 'Daniela Bauer'],
  ['Location', 'San Francisco, CA'],
  ['Affiliation', 'Dev and Builder Engagement at OpenAI'],
]

export const classicDescription = 'Engraved ID. ' + fields.map(([label, value]) => `${label}, ${value}.`).join(' ')

export function ClassicFront() {
  return (
    <>
      <span className={styles.stock} aria-hidden="true" />
      <Portrait className={styles.photo} />
      <span className={styles.idHeading}>Identity Card</span>
      <span className={styles.fields}>
        {fields.map(([label, value]) => (
          <span key={label}><small>{label}</small><span>{value}</span></span>
        ))}
      </span>
      <span className={styles.cutout}><Flower size={60} /></span>
    </>
  )
}
