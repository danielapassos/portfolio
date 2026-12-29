// Optional artwork generation. Keep expensive grain sampling and PNG
// encoding off the browser's first frame when the snow starts falling.
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { field, seededNoise, smooth } from '../src/components/passport/snow-texture.ts'

const dest = name => fileURLToPath(new URL('../public/images/passport/' + name, import.meta.url))

// Tile zero holds the fine mist. The other seven are irregular fragments.
const tile = 64
const variants = 7
async function fragments() {
  const w = tile * (variants + 1)
  const h = tile
  const random = seededNoise(856)
  const mass = field(w, h, 13, random)
  const crust = field(w, h, 4, random)
  const pixels = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < mass.length; i++) {
    const x = (i % tile + .5) / tile * 2 - 1
    const y = (Math.floor(i / w) + .5) / tile * 2 - 1
    const r = Math.sqrt(x * x + y * y)
    const mist = i % w < tile
    const grain = random() + random() - 1
    const depth = .54 - r + mass[i] * .29 + crust[i] * .13 + grain * .21
    const alpha = mist ? .44 + mass[i] * .23 + grain * .24 : smooth(.55 + depth * 3.8)
    const shade = smooth(.29 + y * .85 + x * .32 + crust[i] * .19) * 48
    const light = 252 - shade + grain * 25 + mass[i] * 10
    pixels[4 * i] = light - shade * .35
    pixels[4 * i + 1] = light
    pixels[4 * i + 2] = light + shade * .48
    pixels[4 * i + 3] = 255 * alpha * smooth((1 - r) * (mist ? 1 : 4))
  }
  await sharp(pixels, { raw: { width: w, height: h, channels: 4 } })
    .png({ palette: true, colours: 192, compressionLevel: 9 }).toFile(dest('powder.png'))
}

// The soft, uneven edge masks the wrapper as it moves down. That keeps
// any early brush strokes intact on the canvas underneath.
async function bank() {
  const w = 384
  const h = 384
  const mask = new Uint8ClampedArray(w * h * 4)
  const random = seededNoise(711)
  for (let x = 0; x < w; x++) {
    const edge = h / 2 + 5 * Math.sin(x * .056) + 2 * Math.sin(.33 * x) + Math.sin(.91 * x)
    for (let y = 0; y < h; y++) {
      mask[(y * w + x) * 4 + 3] = 255 * smooth(.5 + (edge - y) / 14 + (random() - .5) * .4)
    }
  }
  await sharp(mask, { raw: { width: w, height: h, channels: 4 } })
    .png({ palette: true, colours: 64, compressionLevel: 9 }).toFile(dest('snow-edge.png'))
}

await fragments()
await bank()
