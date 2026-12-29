import { editions, type CardEdition } from './card-edition'
import { cardDescription, Front } from './engraving'
import { BrazilianFront } from './brazilian-front'
import { classicDescription, ClassicFront } from './classic-front'
import styles from './id-front.module.css'

const brazil = 'Daniela Bauer. Brazilian national. San Francisco, CA. Printed on November 24, 2020.'
const descriptions: Record<CardEdition, string> = {
  ltu: cardDescription,
  classic: classicDescription,
  rg: 'Classic Brazilian RG. ' + brazil,
  cin: 'Contemporary Brazilian CIN. ' + brazil,
}

function CardFace({ edition }: { edition: CardEdition }) {
  if (edition === 'ltu') return <Front />
  if (edition === 'classic') return <ClassicFront />
  return <BrazilianFront edition={edition} />
}

// Use the same visibility rules for the printed face and the flip button’s
// accessible description. The foil, stickers and back are shared across IDs.
export function IdFront({ description = false }: { description?: boolean }) {
  return editions.map(edition => (
    <span key={edition} className={styles[edition]}>
      {description ? descriptions[edition] : <CardFace edition={edition} />}
    </span>
  ))
}
