const clamp = (v: number) => Math.max(0, Math.min(1, v))
export function smooth(value: number) {
  const v = clamp(value)
  return v * v * (3 - 2 * v)
}

export function seededNoise(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// A running box average makes the same soft relief in browsers without canvas
// filter support. The glyph mask has transparent margins on all four sides.
function soften(data: Uint8Array, scratch: Uint8Array, width: number, radius: number) {
  const span = 2 * radius + 1
  const distance = width * radius
  let sum = 0
  for (let i = radius; i < data.length - radius; i++) {
    sum += data[i + radius]
    scratch[i] = Math.round(sum / span)
    sum -= data[i - radius]
  }
  const columns = new Int32Array(width)
  for (let i = distance; i < data.length - distance; i++) {
    const column = i % width
    columns[column] += scratch[i + distance]
    data[i] = Math.round(columns[column] / span)
    columns[column] -= scratch[i - distance]
  }
}

export type Line = { left: number; right: number; y: number }

export type Surface = {
  mask: Uint8ClampedArray
  width: number
  height: number
  unit: number
  lines: Line[]
  dark: boolean
}

// Sample several scales of the same terrain, from broad wind-blown ridges
// down to small clumps. A row of knots is shared by adjacent scanlines.
export function field(width: number, height: number, cell: number, random: () => number) {
  const columns = Math.ceil(width / cell) + 1
  const rows = Math.ceil(height / cell) + 1
  const grid = Float32Array.from({ length: columns * rows }, () => random() * 2 - 1)
  const weights = Float32Array.from({ length: width }, (_, x) => smooth((x / cell) % 1))
  const pixels = new Float32Array(width * height)
  for (let y = 0; y < height; y++) {
    const v = smooth((y / cell) % 1)
    const start = Math.floor(y / cell) * columns
    for (let x = 0; x < width; x++) {
      const i = start + Math.floor(x / cell)
      const u = weights[x]
      const top = grid[i] + (grid[i + 1] - grid[i]) * u
      const bottom = grid[i + columns] + (grid[i + columns + 1] - grid[i + columns]) * u
      pixels[y * width + x] = top + (bottom - top) * v
    }
  }
  return pixels
}

// Keep the terrain continuous. Its thickness shapes the lighting, but
// the distance from the lettering controls the fade into the page.
function drifts({ width, height, unit, lines }: Surface) {
  const bed = new Float32Array(width * height).fill(.64)
  for (const { left, right, y } of lines) {
    const radius = Math.min((right - left) / 2, unit * 4.6)
    const roll = Float32Array.from({ length: width }, (_, x) => {
      const dx = Math.max(0, left + radius - x, x - right + radius) / (radius + unit * 4.2)
      return 1 - dx * dx
    })
    for (let row = 0; row < height; row++) {
      const dy = (row - y) / (unit * 2.2)
      if (Math.abs(dy) > 1) continue
      for (let x = 0; x < width; x++) {
        const i = row * width + x
        const extent = smooth(roll[x] - dy * dy)
        bed[i] += extent * (1 - bed[i])
      }
    }
  }
  return bed
}

// Scatter loose clusters out onto the page and let larger caps collect on
// upward-facing edges of the letters. Store height, not pre-lit dots, so
// adjoining clusters catch the light together.
function pack(input: Surface, bed: Float32Array, ink: Uint8Array, random: () => number) {
  const { width, height, unit, lines } = input
  const loose = new Float32Array(bed.length)
  const heap = (x: number, y: number, radius: number) => {
    const left = Math.max(0, Math.floor(x - radius))
    const right = Math.min(width - 1, Math.ceil(x + radius))
    const top = Math.max(0, Math.floor(y - radius))
    const bottom = Math.min(height - 1, Math.ceil(y + radius))
    for (let row = top; row <= bottom; row++) {
      const dy = row - y
      for (let col = left; col <= right; col++) {
        const i = row * width + col
        const d = radius * radius - dy * dy - (col - x) * (col - x)
        if (d > 0) loose[i] = Math.max(loose[i], Math.sqrt(d) * (.45 + .55 * d / (radius * radius)))
      }
    }
  }
  const cluster = (x: number, y: number, radius: number) => {
    heap(x, y, radius)
    for (let i = 0; i < 9; i++) {
      const dx = (random() - .5) * radius * 3.25
      const dy = (random() - .5) * radius * 1.7
      heap(x + dx, y + dy, radius * (.15 + random() * .62))
    }
  }
  const below = Math.round(unit * .055) * width
  for (const line of lines) {
    const end = Math.floor(line.y) * width
    for (let i = Math.round(line.y - unit * .5) * width; i < end; i++) {
      if (ink[i] < 128 && ink[i + width] >= 128 && ink[i + below] > 183 && random() < 9 / unit) {
        // Snow collects in uneven shelves, with a thicker windward edge
        // and a tail of smaller grains along the top of each stroke.
        const x = i % width
        const y = Math.floor(i / width)
        const radius = unit * (.018 + .065 * random() ** 1.6)
        cluster(x, y - .48 * radius, radius)
        if (radius > unit * .047) {
          cluster(x + radius * .94, y - .33 * radius, radius * .73)
          cluster(x + radius * 1.61, y - .22 * radius, radius * .49)
        }
      }
    }
  }
  for (let n = 0; n < width * height * 79 / (unit * unit); n++) {
    const x = Math.floor(width * random())
    const y = Math.floor(height * random())
    const w = bed[y * width + x]
    // Thin the loose clumps gradually as they reach the raised type.
    if (random() > .88 - .63 * smooth((w - .64) / .36)) continue
    const dx = (random() - .5) * unit * 2.25
    const dy = (random() - .5) * unit * 1.85
    const radius = unit * (.008 + (.027 + .031 * w) * random() ** 13)
    if (radius > unit * .042) cluster(x + dx, y + dy, radius)
    else heap(x + dx, y + dy, radius)
  }
  return loose
}

export function shadeSnow(input: Surface) {
  const { mask, width, height, unit, dark } = input
  const image = new ImageData(width, height)
  const pixels = image.data
  const random = seededNoise(128)
  const glyph = new Uint8Array(width * height)
  const scratch = new Uint8Array(glyph.length)
  for (let i = 0; i < glyph.length; i++) glyph[i] = mask[i * 4 + 3]
  const blur = (data: Uint8Array, r: number) => soften(data, scratch, width, Math.max(1, Math.round(unit * r)))
  blur(glyph, .02)
  blur(glyph, .014)
  const pile = glyph.slice()
  blur(pile, .052)
  blur(pile, .038)

  const bed = drifts(input)
  const loose = pack(input, bed, glyph, random)
  const wind = field(width, height, unit * .85, random)
  const clumps = field(width, height, unit * .22, random)
  const crust = field(width, height, Math.max(1.25, unit * .032), random)
  const elevation = new Float32Array(glyph.length)
  const cap = Math.round(unit * .046) * width
  // Snow builds up more heavily on the upper strokes. A little of the ink
  // stays visible in the gaps, especially along the bottom of each letter.
  for (let i = 0; i < glyph.length; i++) {
    const snow = bed[i]
    loose[i] *= 1 + crust[i] * .29
    elevation[i] = loose[i] * .56
    const drift = snow + wind[i] * .21 + clumps[i] * .09 + crust[i] * .04
    const above = (pile[i + cap] ?? 0) / 255
    const cover = .59 + .12 * wind[i] + .18 * clumps[i] + .11 * crust[i]
    const contour = glyph[i] / 255
    elevation[i] += unit * (
      .064 * smooth(drift * 1.48) + .016 * wind[i] + .008 * clumps[i] + .006 * crust[i]
      + .055 * contour + .088 * above * cover + .105 * pile[i] / 255
    )
  }

  const step = Math.max(1, Math.round(unit * .019))
  const diagonal = step * width + Math.max(1, Math.round(step * .65))
  const cast = width * Math.round(unit * .073) + Math.round(unit * .034)
  const near = width * Math.round(unit * .037) + Math.round(unit * .017)
  // Use all the space above and below the type. A slight variation in
  // density keeps the powder irregular without a visible snow line.
  const top = Math.max(1, input.lines[0].y - .76 * unit)
  const bottom = Math.max(1, height - input.lines[input.lines.length - 1].y - .55 * unit)
  for (let y = 0; y < height; y++) {
    const coverage = smooth(y / top) * smooth((height - 1 - y) / bottom)
    const variation = coverage * (1 - coverage)
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const snow = bed[i]
      const heaped = smooth(loose[i] / (unit * .028))
      const occlusion = Math.max(0, ((loose[i - near] ?? 0) - loose[i]) / (unit * .118))
      const p = i * 4
      const grain = random() + random() - 1
      const scatter = random()
      const texture = clumps[i] * .09 + crust[i] * .1 + grain * .21
      const drift = snow + wind[i] * .17 + texture
      const depth = smooth((drift + .08) * 1.47)
      const ink = mask[p + 3] / 255
      const ice = (.5 * ink + .5 * glyph[i] / 255) * (1 - heaped)
      const rim = (pile[i] / 255) * (1 - ice) * (1 - heaped)
      const shadow = (pile[i - cast] ?? 0) / 255 * (1 - ice) * (1 - heaped)
      const crease = (glyph[i - near] ?? 0) / 255 * (1 - ice) * (1 - heaped)
      const slope = ((elevation[i + diagonal] ?? 0) - (elevation[i - diagonal] ?? 0)) / (2 * step)
      const light = Math.max(-1.45, Math.min(.95, slope)) * (slope < 0 ? 29 : 44)
        + wind[i] * 3 + clumps[i] * 3.5 + crust[i] * 8 + grain * (23 - 8 * ice)
        - (dark ? .54 : 1) * (74 * shadow + 34 * crease + 38 * rim) - occlusion * 29 + (scatter > .95 ? 32 : 0)
      const blue = (dark ? 30 : 2.8) * (1 - .67 * ice) * (1 - .63 * heaped)
        + 15 * shadow + 6 * Math.max(0, -slope)
      const shade = dark ? (1 - ice) * (1 - heaped * .35) * (177 - snow * 22) : 0
      const value = 240 + light + 10 * ice - 20 * occlusion - shade
      pixels[p] = value - blue
      pixels[p + 1] = value - blue * (dark ? .81 : .55)
      pixels[p + 2] = value - blue * (dark ? .53 : .21)
      const reveal = smooth(.34 + clumps[i] * .45 - wind[i] * .23 + crust[i] * .31 + grain * .42
        + ((glyph[i - near] ?? 0) - (glyph[i + near] ?? 0)) / 460)
      const gaps = (1 - heaped) * ink * reveal * .036
      const edge = Math.max(depth, heaped, .65 * occlusion, scatter < snow * .39 ? .85 : .08 * snow)
      const fade = coverage + variation * (.22 * wind[i] + .14 * clumps[i] + .42 * heaped)
      pixels[p + 3] = 255 * fade * Math.max(edge, ink) * (1 - gaps)
    }
  }
  return image
}
