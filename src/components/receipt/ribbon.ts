// Material coordinates are in sheet widths. A row leaving the fixed slot
// travels along a bend. Preserve the arc length on each strip of paper so
// the lettering foreshortens as the loose end curls toward the viewer.
export const columns = 32
export const rows = 112
export const sheetRatio = 706 / 400
export const stride = 7
export const points = (columns + 1) * (rows + 1)
export const stub = .12

// Feed a pixel of paper per pixel scrolled. On a short landscape screen,
// use the whole journey of the slot so the first row is out before it leaves.
export function visibleFeed(top: number, height: number, viewport: number) {
  const finish = Math.max(10, viewport - 24 - height)
  const travel = Math.min(height, Math.max(1, viewport - finish) / (1 - stub))
  return Math.min(1, Math.max(stub, 1 - (top - finish) / travel))
}

export type Pose = {
  feed: number
  sway: number
  lift: number
  twist: number
  flutter: number
}

export function triangles() {
  const indices = new Uint16Array(rows * columns * 6)
  let i = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const a = r * (columns + 1) + c
      const b = a + columns + 1
      indices.set([a, a + 1, b, b, a + 1, b + 1], i)
      i += 6
    }
  }
  return indices
}

const band = (columns + 1) * stride
const peak = (x: number) => Math.exp(-x * x)

export function bend(vertices: Float32Array, { feed, sway, lift, twist, flutter }: Pose, ratio = sheetRatio) {
  const length = feed * ratio
  const step = length / rows
  const curl = Math.min(.225, length * .45)
  const angle = .37 + .53 * lift + .25 * flutter
  const arc = Math.min(.95, Math.max(.12, angle))
  // A short stub at the roller is stiffer than a fully extended sheet.
  const flexibility = feed ** 2
  const swing = (-.009 + sway) * flexibility
  for (let r = 0, k = 0; r <= rows; r++) {
    const t = r / rows
    const s = length * t
    const fromEnd = length - s
    const pin = 1 - Math.exp(-s * 19)
    // A fixed bend at the roller, then shallow creases that travel with
    // the fibres instead of sliding over the text during the feed.
    const material = ratio - fromEnd
    const wave = Math.sin(s * 9 + flutter * 2) * .022 * flutter * t
    const tip = Math.max(0, 1 - fromEnd / curl)
    const turn = 1.6 * swing * t / length
    const drift = swing * t * t + .005 * Math.sin(t * 4.2) * feed
    for (let c = 0; c <= columns; c++, k += stride) {
      const u = c / columns
      const x = u - .5
      const roll = arc * (1 + 1.24 * x) * (1 + twist * x * .7)
      const edge = curl * (1 - Math.cos(tip * roll)) / roll
      const fold = material - .82 + .085 * x + .014 * x * x
      const relief = pin * Math.max(.004,
        .009 + .016 * peak((s - .09) / .092)
        + .007 * peak((material - .37 - .17 * x) / .135)
        + .008 * peak(fold / .12) + .003 * peak(fold / .025)
        + .009 * peak((material - .58 - .41 * u) / .025) * peak(u / .22)
        + .012 * peak((fromEnd - .27 + .23 * x) / .13)
        + .007 * peak((fromEnd - .14 - .39 * (1 - u)) / .027) * peak((1 - u) / .29)
        + .008 * Math.sin(5 * x + 3.1 * material) * Math.sin(6.5 * material)
        + flexibility * ((.013 + lift * .18) * t ** 2 + x * twist * t * .19 + wave) + edge)
      const dx = drift + x * Math.sqrt(Math.max(.78, 1 - turn * turn))
      const previousZ = r ? vertices[k - band + 2] : 0
      const across = r ? dx - vertices[k - band] : 0
      const remaining = Math.max(step * step * .2, step * step - across * across)
      const maxRise = Math.sqrt(remaining) * .92
      const dz = Math.min(maxRise, Math.max(-maxRise, relief - previousZ))
      const advance = Math.sqrt(remaining - dz * dz)
      const y = r ? vertices[k - band + 1] + Math.max(.08 * step, advance - x * turn / r) : 0
      vertices[k] = dx
      vertices[k + 1] = y
      vertices[k + 2] = previousZ + dz
      vertices[k + 3] = u
      vertices[k + 4] = 1 - feed * (1 - t)
    }
  }

  // Central differences across both material axes give continuous lighting
  // even on a small mesh. Project only after measuring the actual slopes.
  for (let i = 0; i < vertices.length; i += stride) {
    const left = i % band === 0 ? i : i - stride
    const right = (i + stride) % band === 0 ? i : i + stride
    const up = i < band ? i : i - band
    const down = i + band >= vertices.length ? i : i + band
    const rise = vertices[down + 2] - vertices[up + 2]
    const run = vertices[down + 1] - vertices[up + 1]
    const slope = rise / Math.max(.001, run)
    vertices[i + 5] = (vertices[right + 2] - vertices[left + 2] -
      slope * (vertices[right + 1] - vertices[left + 1])) / (vertices[right] - vertices[left])
    vertices[i + 6] = slope
  }
}
