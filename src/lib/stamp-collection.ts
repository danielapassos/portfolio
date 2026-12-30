import countries from '@/content/countries.json'
import sheets from '@/content/clubs.json'

export const collections = ['Travel', 'Clubs', 'Vintage', 'Post', 'Labels', 'Retro', 'Coffee'] as const
export type Collection = typeof collections[number]

// Travel keeps the existing hand-placed grid and the shared AVIF sheets.
// Each extra row of six supplies its own WebPs, ready for use outside the site.
type Position = Omit<typeof countries[number], 'crop'>
export type Postmark = Position & ({ crop: number[] } | { src: string; label: string })

function page(name: Collection): Postmark[] {
  if (name === 'Travel') return countries
  return sheets.filter(s => s.collection === name).flatMap((row, i) =>
    Object.entries(row.items).map(([code, label], j) => ({
      code, label, src: '/stamps/' + code + '.webp', shape: row.shape,
      sheet: i + 1, x: 54 + j * 82 + (i % 2 ? 5 : -5),
      y: 79 + 60 * i + [1, -2, 2, 0, -1, 1][j],
      width: row.shape === 'round' ? 54 : 48,
      angle: [-7, 5, -2, 6, -5, 4][(i + j) % 6],
    })),
  )
}

export const albums = Object.fromEntries(
  collections.map(name => [name, page(name)]),
) as Record<Collection, Postmark[]>

const marks = new Map(Object.values(albums).flat().map(mark => [mark.code, mark]))
const regions = new Intl.DisplayNames('en', { type: 'region' })

export function stampName(code: string) {
  const mark = marks.get(code)
  if (!mark) return code
  return 'label' in mark ? mark.label : regions.of(code) ?? code
}

export const findStamp = (code: string) => marks.get(code)
