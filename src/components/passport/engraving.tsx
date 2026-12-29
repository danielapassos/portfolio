import { Portrait } from './portrait'
import styles from './id-front.module.css'

const givenName = 'Daniela'
const surname = 'Bauer'
const nationality = 'BRA'
const permit = 'Leidimas laikinai gyventi'
const printedOn = '24 11 2020'

export const cardDescription = [
  `Lithuanian residence permit. ${givenName} ${surname}.`,
  `Nationality, ${nationality}. Temporary residence permit.`,
  `Card printed on ${printedOn}.`,
].join(' ')

export function Front() {
  return (
    <span className={styles.paper} aria-hidden="true" lang="lt">
      <span className={styles.band}>
        <span className={styles.code}>LTU</span>
        <svg className={styles.emblem} viewBox="0 0 44 25" fill="currentColor" focusable="false">
          <path d="M0 0H44V11.25H29.5a7.6 7.6 0 0 0-15 0H0Z" />
          <path d="M0 25H44V13.75H29.5a7.6 7.6 0 0 1-15 0H0Z" />
          <circle cx="22" cy="12.5" r="5.1" />
        </svg>
        <span className={styles.title}>Leidimas gyventi</span>
      </span>
      <Portrait />
      <span className={styles.name}>
        <small>PAVARDĖS Vardai / SURNAMES Forenames</small>
        <span>{surname}</span>
        <span>{givenName}</span>
      </span>
      <span className={styles.fields}>
        <span><small>Lytis / Sex</small>MOT.</span>
        <span><small>Pilietybė / Nationality</small>{nationality}</span>
        <span><small>Gimimo data / Date of birth</small></span>
      </span>
      <span className={styles.permit}>
        <span><small>Leidimo rūšis / Type of permit</small>{permit}</span>
        <span><small>Kortelė atspausdinta</small>{printedOn}</span>
      </span>
      <small className={styles.remarks}>Pastabos / Remarks</small>
      <span className={styles.footer} lang="en">Residence permit</span>
    </span>
  )
}
