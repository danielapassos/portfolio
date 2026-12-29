// The size and center are percentages of the front of the 518 × 324 ID.
export const cardRatio = 518 / 324
export const designs = {
  plane: { name: 'Airplane', image: [260, 184], width: 10.8, angle: 4, x: 88.5, y: 78 },
  computer: { name: 'Happy computer', image: [259, 260], width: 9.15, angle: 9, x: 89, y: 28.5 },
  brasil: { name: 'Brasil', image: [260, 203], width: 10.875, angle: -12, x: 52, y: 83 },
  skis: { name: 'Skis', image: [234, 259], width: 7.95, angle: -9, x: 10, y: 81 },
  tools: { name: 'Hammer and wrench', image: [260, 253], width: 8.025, angle: 8, x: 32, y: 81 },
} as const

export type StickerId = keyof typeof designs
export const sheet = Object.keys(designs) as StickerId[]
export type Placement = { id: StickerId; x: number; y: number }

export function position(id: StickerId, x: number = designs[id].x, y: number = designs[id].y): Placement {
  const { width, image, angle } = designs[id]
  const height = width * image[1] / image[0]
  const radians = Math.abs(angle) * Math.PI / 180
  const margin = (w: number, h: number) => 1.25 + (w * Math.cos(radians) + h * Math.sin(radians)) / 2
  const bound = (value: number, pad: number) => Math.min(100 - pad, Math.max(pad, value))
  return { id, x: bound(x, margin(width, height)), y: bound(y, margin(height, width) * cardRatio) }
}

export const initial: Placement[] = []

export function restore(source: string | null): Placement[] {
  if (!source) return initial
  try {
    const value = JSON.parse(source)
    if (!Array.isArray(value)) return initial
    const result: Placement[] = []
    for (const mark of value) {
      // Keep the rest of a visitor's saved layout when retiring the skier.
      if (mark?.id === 'skier') continue
      if (!sheet.includes(mark?.id) || result.some(item => item.id === mark.id) ||
        !Number.isFinite(mark.x) || !Number.isFinite(mark.y)) return initial
      result.push(position(mark.id, mark.x, mark.y))
    }
    return result
  } catch {
    return initial
  }
}
