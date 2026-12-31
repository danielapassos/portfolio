import sharp from 'sharp'
import { fileURLToPath } from 'node:url'

// Render the two planes once so a phone can spend the full 400 ms on the reveal.
// Depth increases towards the vanishing point. Slightly different twists let
// the light catch both surfaces as they pass the viewer.
for (let plane = 0; plane < 2; plane++) {
  const size = plane ? 240 : 420
  const pixels = new Uint8ClampedArray(size * size * 4)
  for (let y = 0, i = 0; y < size; y++) {
    const dy = (2 * y + 1) / size - 1
    for (let x = 0; x < size; x++, i += 4) {
      const dx = (2 * x + 1) / size - 1
      const r = Math.sqrt(dx * dx + dy * dy)
      if (r > 1.01 || r < .055) continue
      const z = -Math.log(r)
      const angle = Math.atan2(dy, dx)
      const twist = angle + z * (plane ? -1.3 : 1.04)
      const wave = 8.5 * z + .48 * Math.sin(2 * twist) + .18 * Math.sin(angle * 3 - z)
      const highlight = .5 + .5 * Math.cos(wave + (plane ? 2.3 : 0))
      const side = .5 + .5 * Math.sin(2 * twist - z * .55)
      const light = plane
        ? highlight * highlight * side
        : (.52 * highlight + .48 * highlight ** 9) * (.24 + .76 * side)
      // 80–95% black over white, or the exact inverse. Keep the page
      // colours confined to the aperture, including during the zoom.
      const opacity = .95 - .15 * light
      const value = Math.round(255 * opacity)
      const k = Math.min(1, (r - .055) / .075)
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value
      pixels[i + 3] = 255 * k * k * (3 - 2 * k) * (plane ? light * .61 : 1)
    }
  }
  const image = sharp(pixels, { raw: { width: size, height: size, channels: 4 } })
  const url = new URL('../public/images/passport/tunnel-' + plane + '.webp', import.meta.url)
  await image.webp({ lossless: true, effort: 6 }).toFile(fileURLToPath(url))
}
