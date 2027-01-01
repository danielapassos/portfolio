import sharp from 'sharp'
import { fileURLToPath } from 'node:url'

// Bake the lighting into two alternating, seamless wave shapes. The browser
// only has to transform and composite them, even during the final rush.
const ridge = (x, width) => Math.exp(-(x * x) / (width * width))
function smooth(x) {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}

for (let plane = 0; plane < 2; plane++) {
  const size = 476
  const offset = plane ? 1 : -1
  const pixels = new Uint8ClampedArray(size * size * 4)
  for (let y = 0, i = 0; y < size; y++) {
    const dy = (2 * y + 1) / size - 1
    for (let x = 0; x < size; x++, i += 4) {
      const dx = (2 * x + 1) / size - 1
      const r = Math.sqrt(dx * dx + dy * dy)
      if (r >= 1 || r < .17) continue

      // Twist the contour in log-polar space so its folds spiral as they grow.
      // d is the distance from the lip. Leave the center open for the next wave.
      const z = Math.log(r / .335)
      const angle = Math.atan2(dy, dx) - .63 * z + .058 * offset
      const fold = .201 * Math.sin(3 * angle + .325 * Math.sin(angle + .7))
        + .093 * Math.sin(2 * angle - .9 + .4 * offset)
        + .048 * Math.sin(5 * angle - .82 + .46 * offset)
      const d = z - fold
      if (d < -.055) continue

      // A broad curved face, a narrow rim and a softer reflection behind it.
      const side = .5 + .5 * Math.cos(2 * (angle + d * .66) + 1.2 + plane * 1.8)
      const shine = .5 + .5 * Math.sin(3 * angle - .4 * offset + 1.1 * fold + 1.33 * d)
      const turn = .5 + .5 * Math.sin(d * 5.2 - 2.8 * fold + 2 * angle + .95 * offset)
      const u = d + .035 * Math.sin(3 * angle + .37 + d * 3.7)
      const face = (31 + 66 * shine) * ridge(u - .059, .144)
        + (20 + 44 * side + 31 * shine) * ridge(d - .028, .044)
        + (7 + 56 * side) * ridge(u - .184, .043)
      const reflection = (11 + 43 * turn) * ridge(d - .446, .144)
        + (6 + 31 * turn) * ridge(d - .513, .047)
        + (7 + 21 * side) * Math.sin(d * 29 + angle) ** 2 * ridge(u - .27, .151)

      // Opacity is animated per wave. Only feather the two edges here.
      pixels[i] = pixels[i + 1] = pixels[i + 2] = 255 - 1.24 * (3 + face + reflection)
      pixels[i + 3] = 255 * smooth((d + .055) / .096) * smooth((1 - r) / .24)
    }
  }
  const image = sharp(pixels, { raw: { width: size, height: size, channels: 4 } })
  const url = new URL('../public/images/passport/tunnel-' + plane + '.webp', import.meta.url)
  // These ship inline. Near-lossless encoding keeps neutral greys and the
  // smooth alpha ramp without paying for every one-step change in shading.
  await image.webp({ nearLossless: true, quality: 80, effort: 6 }).toFile(fileURLToPath(url))
}
