import { albums, collections, findStamp, type Collection } from '@/lib/stamp-collection'

// Coordinates are in the stationery's native pixels, independent of screen size.
export const width = 1683
export const height = 935
export type Stamp = { id: number; code: string; x: number; y: number; size: number; angle: number }
export type Card = { message: string; recipient: string; stamps: Stamp[] }
export type Field = 'message' | 'recipient'

export const initial: Card = {
  message: 'Wish you\nwere here!',
  recipient: 'To a friend',
  stamps: [
    { id: 0, code: 'IT', x: 315, y: 653, size: 391, angle: -10 },
    { id: 1, code: 'BR', x: 610, y: 680, size: 312, angle: 6 },
    { id: 2, code: 'US', x: 1445, y: 262, size: 314, angle: 6 },
  ],
}

const first = ['AT', 'CL', 'CA', 'FR', 'EC', 'PT', 'FI']
export const trays = Object.fromEntries(collections.map(name => {
  const codes = albums[name].map(stamp => stamp.code)
  const travel = name === 'Travel'
  return [name, travel ? [...first, ...codes.filter(code => !first.includes(code))] : codes]
})) as Record<Collection, string[]>

export const wide = (code: string) => findStamp(code)?.shape === 'wide'
export const ratio = (code: string) => wide(code) ? 1.45 : 1
export const radians = (angle: number) => angle * Math.PI / 180

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi))

// Leave the entire stamp on the card even after it is rotated or enlarged.
export function fit(stamp: Stamp): Stamp {
  const size = clamp(stamp.size, 140, 510)
  const angle = radians(stamp.angle)
  const cos = Math.abs(Math.cos(angle))
  const sin = Math.abs(Math.sin(angle))
  const round = findStamp(stamp.code)?.shape === 'round'
  const h = size / ratio(stamp.code)
  const dx = round ? size / 2 : (size * cos + h * sin) / 2
  const dy = round ? size / 2 : (size * sin + h * cos) / 2
  return { ...stamp, size, x: clamp(stamp.x, dx, width - dx), y: clamp(stamp.y, dy, height - dy) }
}

export function addStamp(stamps: Stamp[], code: string, id: number): Stamp {
  const size = wide(code) ? 350 : 272
  const angle = Math.round(Math.random() * 28 - 14)
  const locations = [[1440, 720], [1015, 745], [925, 226], [1230, 735], [570, 670], [240, 670], [1430, 235]]
  const [x, y] = locations.find(([x, y]) =>
    stamps.every(s => Math.hypot(x - s.x, y - s.y) > (size + s.size) * .39)
  ) ?? [300 + Math.random() * 1050, 360 + Math.random() * 365]
  return fit({ id, code, size, angle, x, y })
}

export function shuffled(stamps: Stamp[]) {
  // Shuffle positions, keeping the upper-left corner free for the handwritten note.
  const slots = [[1440, 254], [280, 666], [613, 681], [1300, 729], [957, 205], [951, 684]]
  const remaining = [...stamps]
  const result: Stamp[] = []
  while (remaining.length) {
    const [stamp] = remaining.splice(Math.floor(Math.random() * remaining.length), 1)
    const [x, y] = slots[result.length % slots.length]
    result.push(fit({
      ...stamp, x: x + Math.random() * 116 - 58, y: y + Math.random() * 100 - 50,
      angle: Math.round(Math.random() * 42 - 21),
    }))
  }
  return result
}
