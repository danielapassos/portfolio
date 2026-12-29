// Bake small, transparent icons. The browser only needs a regular <img>.
// Change the hue or the SVG mould in button-shapes.mjs, then run npm run render:buttons.
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { moulds } from './button-shapes.mjs'

const size = 384
const width = 2 * size
const length = width * width
const clamp = v => Math.min(1, Math.max(0, v))
const bell = x => Math.exp(-x * x)
const folder = 'public/buttons'

// Approximate the distance to the side of the mould. Both passes update in place.
function distance(mask) {
  const d = Float32Array.from(mask, v => v > 0 ? width : 0)
  for (const step of [1, -1]) {
    const row = width * step
    for (let i = step > 0 ? width + 1 : length - width - 2; i > width && i < length - width - 1; i += step) {
      if (!d[i]) continue
      d[i] = Math.min(d[i], d[i - step] + 1, d[i - row] + 1,
        Math.min(d[i - row - 1], d[i - row + 1]) + Math.SQRT2)
    }
  }
  return d
}

// A few separable box filters soften the ridge between two connected strokes.
function soften(source, radius, passes) {
  const dest = source.slice()
  const scratch = new Float32Array(length)
  for (let pass = 0; pass < passes; pass++) {
    for (const [a, b, stride] of [[dest, scratch, 1], [scratch, dest, width]]) {
      for (let row = 0; row < width; row++) {
        const base = stride === 1 ? row * width : row
        let sum = 0
        for (let x = 0; x < radius; x++) sum += a[base + x * stride]
        for (let x = 0; x < width; x++) {
          if (x + radius < width) sum += a[base + (x + radius) * stride]
          if (x > radius) sum -= a[base + (x - radius - 1) * stride]
          b[base + x * stride] = sum / (2 * radius + 1)
        }
      }
    }
  }
  return dest
}

function rgb(hue) {
  const h = hue / 60
  return [3, 1, 5].map(n => clamp(2 - Math.abs((n + h) % 6 - 3)))
}

async function cast(hue, path) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${width}" height="${width}"
    fill="white" stroke-linejoin="round" stroke-linecap="round">${path}</svg>`
  const mask = await sharp(Buffer.from(svg)).extractChannel('alpha').raw().toBuffer()
  const d = distance(mask)
  const dome = soften(d, 30, 3)
  const radius = width * 0.105
  const surface = soften(d.map((v, i) => {
    if (!v) return 0
    const arc = 1 - clamp(v / radius)
    return radius * 0.69 * Math.sqrt(1 - arc * arc) + dome[i] * 0.45
  }), 7, 3)

  const pixels = Buffer.alloc(4 * length)
  const dye = rgb(hue)
  const rimDye = rgb(hue + (hue <= 50 || (hue > 165 && hue < 265) ? -11 : 12) + 360)
  const lightDye = rgb(hue + (hue <= 72 || hue > 260 ? 15 : -13) + 360)
  let seed = hue
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)

  for (let i = 0; i < length; i++) {
    if (!mask[i]) continue
    const x = (i % width) / width
    const y = (i / width | 0) / width
    const depth = d[i] / radius
    const wobble = Math.sin(37 * y + 5 * Math.sin(11 * x)) + Math.cos(32 * x + 2 * Math.cos(24 * y))
    const dx = (surface[i - 1] - surface[i + 1]) / 2 + 0.02 * wobble
    const dy = (surface[i - width] - surface[i + width]) / 2 + 0.017 * Math.cos(53 * x + 7 * y)
    const nz = 1 / Math.sqrt(1 + dx * dx + dy * dy)
    const nx = dx * nz, ny = dy * nz
    const incidence = -0.37 * nx - 0.86 * ny + 0.27 * nz

    // A dark meniscus, a pool of refracted light opposite the softbox,
    // and small reflections along the outer edge of the button.
    const rim = bell((depth - 0.083) / 0.093)
    const glow = bell((depth - 0.28) / 0.18) * clamp(0.55 - incidence)
    const strip = bell((ny + 0.59) / 0.071) * bell((nx + 0.19) / 0.5)
    const light = bell((nx + 0.42) / 0.118) * bell((ny + 0.37) / 0.095)
    const edge = bell((nz - 0.4) / 0.082) * (0.52 + 0.31 * Math.sin(15 * x - 8 * y))
    const bounce = bell((nx - 0.78) / 0.059) * bell((ny + 0.18) / 0.42)
    const accent = bell((ny + 0.79) / 0.035) * bell((nx - 0.12) / 0.28)
    const shine = clamp(1.25 * strip + 1.2 * light + 0.75 * bounce + edge + 0.84 * accent)
    const value = 0.69 + 0.215 * incidence + 0.12 * nz - 0.33 * rim + 0.63 * glow + 0.011 * wobble
    const white = 0.04 + 0.07 * nz + 0.145 * clamp(incidence) + 0.33 * glow
    const fleck = (random() - 0.5) * 0.045
    for (let c = 0; c < 3; c++) {
      let pigment = dye[c] + (rimDye[c] - dye[c]) * clamp(1 - depth)
      pigment += (lightDye[c] - pigment) * clamp(glow + 0.35 * incidence)
      const base = clamp((pigment + (1 - pigment) * white) * value + fleck)
      pixels[i * 4 + c] = Math.round(255 * (base + (1 - base) * shine))
    }
    pixels[i * 4 + 3] = Math.round(mask[i] * (0.91 + 0.09 * clamp(nz + shine)))
  }
  return sharp(pixels, { raw: { width, height: width, channels: 4 } })
    .resize(size, size).webp({ quality: 89, alphaQuality: 90 }).toBuffer()
}

await mkdir(folder + '/icons', { recursive: true })
for (const [group, designs] of Object.entries(moulds)) {
  for (const [name, [hue, path]] of Object.entries(designs)) {
    await writeFile(`${folder}/icons/${name}.webp`, await cast(hue, path))
  }
  console.log(group, Object.keys(designs).length)
}

await import('./render-catalog.mjs')
