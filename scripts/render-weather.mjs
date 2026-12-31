// Render the cloud volume and glass in advance. Both scenes can use the
// same sky and the browser only needs transforms and alpha compositing.
import sharp from 'sharp'

const folder = 'public/images/passport/'

const clamp = v => Math.max(0, Math.min(1, v))
let seed = 862146
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
const lattice = Float32Array.from({ length: 64 ** 3 }, () => random() * 2 - 1)
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  let a = x - i, b = y - j, c = z - k
  a *= a * (3 - 2 * a)
  b *= b * (3 - 2 * b)
  c *= c * (3 - 2 * c)
  const x0 = i & 63, x1 = (i + 1) & 63
  const y0 = (j & 63) << 6, y1 = ((j + 1) & 63) << 6
  const z0 = (k & 63) << 12, z1 = ((k + 1) & 63) << 12
  return ((1 - a) * lattice[x0 + y0 + z0] + a * lattice[x1 + y0 + z0]) * (1 - b) * (1 - c)
    + ((1 - a) * lattice[x0 + y1 + z0] + a * lattice[x1 + y1 + z0]) * b * (1 - c)
    + ((1 - a) * lattice[x0 + y0 + z1] + a * lattice[x1 + y0 + z1]) * (1 - b) * c
    + ((1 - a) * lattice[x0 + y1 + z1] + a * lattice[x1 + y1 + z1]) * b * c
}

function vapor(x, y, z) {
  let n = 0, weight = .56
  for (let i = 0; i < 7; i++) {
    n += noise(x, y, z) * weight
    weight *= .53
    const u = 1.82 * x + y * .98 + 15.31
    y = -.98 * x + 1.82 * y + 1.41
    x = u
    z = z * 2.06 + 7.29
  }
  return n
}

const width = 1164, height = 880
const light = new Float32Array(width * height).fill(1)
const radiance = new Float32Array(width * height).fill(.56)
// Integrate an oblique shaft of light from behind the clouds, back to front.
// Keep the last slice of illumination to shade the next one.
for (let slice = 0; slice < 46; slice++) {
  const depth = slice / 45
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const i = y * width + x
      const px = (x - width / 2) / 600, py = (y - 280) / 600
      const field = vapor(px * 5.2 + depth * .72, py * 6.1, 4.6 + depth * 2.6)
      const density = clamp((field + .135 - .28 * (depth - .34) - .045 * py) * 2.2)
      const trans = Math.exp(-density * .53)
      const sun = y < 6 || x < 3 ? .24 : light[i - 6 * width - 3]
      const glow = .036 + .33 * (1 - depth) + .74 * sun
      light[i] = trans * sun
      radiance[i] = radiance[i] * trans + (1 - trans) * glow
    }
  }
}

const shade = new Uint8ClampedArray(width * height * 3)
for (let i = 0; i < radiance.length; i++) {
  const v = clamp(1.31 * radiance[i] - .075)
  shade[i * 3] = 8 + 179 * v
  shade[i * 3 + 1] = 15 + 201 * v
  shade[i * 3 + 2] = 30 + 229 * v
}
await sharp(shade, { raw: { width, height, channels: 3 } })
  .extract({ left: 140, top: 280, width: 1024, height: 600 })
  .webp({ quality: 91 }).toFile(folder + 'storm.webp')

// Supersample the small droplets so a glint survives at phone scale.
const tile = 128
const drops = new Uint8ClampedArray(8 * tile * tile * 4)
const beam = (v, w) => Math.exp(-(v * v) / (w * w))
for (let d = 0; d < 8; d++) {
  const k = d * 2.394
  for (let j = 0; j < tile; j++) {
    for (let i = 0; i < tile; i++) {
      const y = (j + .5 - tile / 2) / 45
      const neck = d < 4 ? 1 : 1 + .41 * Math.max(0, .3 - y)
      const x = (i + .5 - tile / 2) / 45 * neck + .05 * Math.sin(4 * y + k)
      const a = Math.atan2(y, x)
      const radius = .986 + .061 * Math.sin(3 * a + k) + .024 * Math.sin(5 * a - k)
      const r = Math.sqrt(x * x + y * y) / radius
      const slot = (j * tile * 8 + d * tile + i) * 4
      if (r >= 1) {
        const shadow = .36 * beam(r - 1, .19) * clamp(.65 + .45 * y + .25 * x)
        drops.set([12, 20, 31, 255 * shadow], slot)
        continue
      }
      const edge = Math.sqrt(1 - r * r)
      // A spherical cap refracts an inverted horizon and reflects a bright
      // overcast sky near the rim. Surface reflections increase at grazing angles.
      const bend = 1 / (Math.sqrt(1 - .5625 * r * r) + .75 * edge)
      const h = y * bend + .046 * Math.sin(11 * x + k) + .06 * Math.cos(6 * x)
      const sky = clamp((h - .04) * 5.5)
      const fresnel = .02 + .98 * (1 - edge) ** 5
      const horizon = .13 + .56 * sky + .13 * noise(3 * x, 3 * y, k)
      const rim = beam(r - .9, .071) * (.68 + .3 * Math.sin(2 * a - .4))
      const sun = beam(r - .79, .053) * beam(x + .31, .42) * (y < 0 ? 1 : 0)
      const hot = 1.8 * beam(y + .53, .07) * beam(x + .44, .075)
      const focus = beam(h - .64, .16) * beam(x - .24, .5)
      const spec = sun + hot + .61 * focus + .36 * fresnel
      const intensity = clamp(horizon * (1 - rim) + spec)
      const alpha = clamp(.14 + .5 * r * r + .65 * rim + spec + .18 * (1 - sky))
      drops.set([4 + 246 * intensity, 12 + 246 * intensity, 24 + 241 * intensity, 255 * alpha], slot)
    }
  }
}
await sharp(drops, { raw: { width: 8 * tile, height: tile, channels: 4 } })
  .resize(8 * 72, 72).webp({ quality: 92, alphaQuality: 98 }).toFile(folder + 'beads.webp')
