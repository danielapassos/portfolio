// Work in the ID's 518 × 305 design coordinates. The browser scales the whole
// arrangement with the card, including while the device is being rotated.
type Print = { x: number; y: number; width: number; angle: number; shape: string }
// Leave space above the prints for the fixed Visas heading.
const left = 14, right = 504, top = 46, bottom = 292
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

export const fullWidth = (shape: string) =>
  shape === 'wide' ? 206 : shape === 'square' ? 150 : 168

// Small stamps keep a circular clearance around their corners. The large one
// gets a tighter fit so its neighbours can sit along the straight edges.
function radius(stamp: Print) {
  return stamp.width * (stamp.shape === 'round' ? .5 : stamp.shape === 'wide' ? .58 : .67)
}

// Return the closest edge with space for the displaced print, or no edge
// if neither one would keep it on the card.
function nearestEdge(point: number, low: number, high: number, min: number, max: number) {
  if (low < min) return high <= max ? high : undefined
  if (high > max) return low
  return point - low <= high - point ? low : high
}

export function spread(stamps: readonly Print[], active: number) {
  const source = stamps[active]
  const width = fullWidth(source.shape)
  const round = source.shape === 'round'
  // Reserve a little extra space for the rotated corners of the paper stamps.
  const edge = round ? 0 : 3
  const rx = width / 2 + edge
  const ry = width / (source.shape === 'wide' ? 2.9 : 2) + edge
  // Edge stamps expand inwards. Leave a lane for neighbours around inner stamps.
  const x = clamp(source.x, left + rx + (source.x < 90 ? 0 : 43), right - rx - (source.x > 422 ? 0 : 43))
  const space = round ? 28 : 40
  const y = clamp(source.y, top + ry + (source.y < 110 ? 0 : space), bottom - ry - (source.y > 230 ? 0 : space))

  const poses = stamps.map((stamp, i) => {
    if (i === active) return { ...stamp, x, y, width, angle: stamp.angle * .14, delay: 0 }
    const dx = stamp.x - source.x, dy = stamp.y - source.y
    // A wave travels out from the original position. Neighbours closer than
    // one row shrink the most and start moving first.
    const distance = Math.hypot(dx, dy) || 1
    const pressure = Math.exp(-Math.max(0, distance - 60) / 125)
    return {
      ...stamp,
      x: stamp.x + pressure * (.56 * (x - source.x) + dx / distance * 38),
      y: stamp.y + pressure * (.56 * (y - source.y) + dy / distance * 31),
      width: stamp.width * (.78 - .34 * pressure),
      angle: stamp.angle + 7 * pressure * (dy - dx) / distance,
      delay: Math.round((1 - pressure) * 85),
    }
  })

  // Separate only the prints that would intersect. Relax the small ones
  // against one another while the selected print stays anchored.
  const small = poses.filter((_, i) => i !== active)
  const radii = small.map(radius)
  for (let pass = 0; pass < 48; pass++) {
    let moved = 0
    for (let i = 0; i < small.length; i++) {
      const a = small[i], r = radii[i]
      const startX = a.x, startY = a.y
      for (let j = 0; j < i; j++) {
        const b = small[j]
        const dx = b.x - a.x, dy = b.y - a.y
        const min = r + radii[j] + 5
        if (dx * dx + dy * dy >= min * min) continue
        const push = (min / (Math.hypot(dx, dy) || 1) - 1) / 2
        a.x -= dx * push
        a.y -= dy * push
        b.x += dx * push
        b.y += dy * push
      }
      a.x = clamp(a.x, left + r, right - r)
      a.y = clamp(a.y, top + r, bottom - r)
      const dx = a.x - x, dy = a.y - y
      const gap = r + 4
      const d = Math.hypot(dx, dy)
      if (round && d < rx + gap) {
        const stretch = (rx + gap) / (d || 1)
        a.x = clamp(x + dx * stretch, left + r, right - r)
        a.y = clamp(y + dy * stretch, top + r, bottom - r)
      } else if (!round && Math.abs(dx) < rx + gap && Math.abs(dy) < ry + gap) {
        const side = nearestEdge(a.x, x - rx - gap, x + rx + gap, left + r, right - r)
        const end = nearestEdge(a.y, y - ry - gap, y + ry + gap, top + r, bottom - r)
        if (side !== undefined && (end === undefined || Math.abs(side - a.x) < Math.abs(end - a.y))) {
          a.x = side
        } else if (end !== undefined) {
          a.y = end
        }
      }
      moved = Math.max(moved, Math.abs(startX - a.x), Math.abs(startY - a.y))
    }
    if (moved < .02) break
  }
  return poses
}
