import localFont from 'next/font/local'
import type { CardEdition } from './card-edition'
import { Portrait } from './portrait'
import styles from './brazilian-front.module.css'

const ink = localFont({
  src: '../../app/fonts/OoohBaby.woff2',
  variable: '--card-ink',
  adjustFontFallback: false,
  preload: false,
})

const fields = [
  ['name', 'Nome', 'Name', 'DANIELA BAUER'],
  ['nation', 'Nacionalidade', 'Nationality', 'BRASILEIRA'],
  ['sex', 'Sexo', 'Sex', 'F'],
  ['city', 'Residência', 'Residence', 'SÃO FRANCISCO, CA'],
  ['printed', 'Data de impressão', 'Print date', '24/11/2020'],
] as const

export function BrazilianFront({ edition }: { edition: Extract<CardEdition, 'rg' | 'cin'> }) {
  return (
    <span className={`${styles.paper} ${styles[edition]} ${ink.variable}`} lang="pt-BR" aria-hidden="true">
      <span className={styles.heading}>República Federativa do Brasil</span>
      <Portrait className={styles.portrait} />
      {fields.map(([id, label, english, value]) => (
        <span key={id} className={`${styles.field} ${styles[id]}`}>
          <small>{label}{edition === 'cin' && <em lang="en"> / {english}</em>}</small>
          <b>{value}</b>
        </span>
      ))}
      <span className={styles.hand}>danizer.es</span>
      {edition === 'rg' && <span className={styles.stamp} />}
      <span className={styles.footer}>Carteira de identidade</span>
    </span>
  )
}
