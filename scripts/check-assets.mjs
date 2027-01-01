import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import sharp from 'sharp'
import { moulds } from './button-shapes.mjs'
import { designs, width } from '../src/components/receipt/designs.ts'
import { bend, columns, points, rows, stride } from '../src/components/receipt/ribbon.ts'

const json = file => JSON.parse(readFileSync(file, 'utf8'))
const packs = json('src/content/clubs.json')
const catalog = JSON.parse(readFileSync('public/kit/catalog.js', 'utf8').split('const catalog = ')[1])

async function checkImage(path, size, fullBleed = false) {
  const image = sharp(path)
  const meta = await image.metadata()
  assert.equal(meta.format, 'webp', path)
  assert.equal(meta.width, size, path)
  assert.equal(meta.height, size, path)
  assert.equal(meta.hasAlpha, true, path)
  const mask = await image.extractChannel('alpha').raw().toBuffer()
  assert.ok(mask.includes(0) && mask.some(value => value > 240), path)
  // The original coasters and caps print to the edge. Leave space around
  // individual buttons and die-cut stamps so rotated details stay intact.
  if (fullBleed) return
  for (let i = 0; i < size; i++) {
    const at = i * size
    assert.ok(Math.max(mask[i], mask[mask.length - i - 1], mask[at], mask[at + size - 1]) < 8, path)
  }
}

test('Weather textures include a full sky and eight transparent droplets', async () => {
  const sky = await sharp('public/images/passport/storm.webp').metadata()
  assert.deepEqual([sky.width, sky.height], [1024, 600])
  const drops = sharp('public/images/passport/beads.webp')
  const { width, height } = await drops.metadata()
  assert.deepEqual([width, height], [8 * 72, 72])
  const alpha = await drops.extractChannel('alpha').raw().toBuffer()
  for (let i = 0; i < width; i += height) {
    assert.ok(alpha[i] < 8)
    assert.ok(alpha[i + width * 36 + 36] > 40)
  }
})

test('Both tunnel waves have a clear opening, feathered edges and contrasting grey folds', async () => {
  for (const plane of [0, 1]) {
    const { data, info } = await sharp('public/images/passport/tunnel-' + plane + '.webp')
      .raw().toBuffer({ resolveWithObject: true })
    assert.equal(info.channels, 4)
    const center = Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)
    assert.equal(data[center * 4 + 3], 0)
    assert.equal(data[3], 0)
    let low = 255, high = 0, feathered = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue
      assert.equal(data[i], data[i + 1])
      assert.equal(data[i], data[i + 2])
      if (data[i + 3] < 255) feathered++
      else {
        low = Math.min(low, data[i])
        high = Math.max(high, data[i])
      }
    }
    assert.ok(feathered > info.width * info.height * .05)
    assert.ok(high - low > 180)
  }
})

test('Each 3D button has artwork, a unique name and a place in the offline kit', async () => {
  const seen = new Set()
  assert.deepEqual(Object.keys(catalog.buttons), Object.keys(moulds))
  for (const [group, shapes] of Object.entries(moulds)) {
    assert.deepEqual(Object.keys(catalog.buttons[group]), Object.keys(shapes))
    for (const id of Object.keys(shapes)) {
      assert.match(id, /^[a-z0-9-]+$/)
      assert.ok(!seen.has(id), id)
      seen.add(id)
      await checkImage('public/buttons/icons/' + id + '.webp', 384)
    }
  }
})

test('Every collectible stamp fits in its album and matches the downloadable kit', async () => {
  const seen = new Set(json('src/content/countries.json').map(country => country.code))
  assert.deepEqual(Object.keys(catalog.stamps), packs.map(row => row.group))
  assert.deepEqual(Object.keys(catalog.albums), ['Clubs', 'Vintage', 'Post', 'Labels', 'Retro', 'Coffee'])
  for (const [collection, groups] of Object.entries(catalog.albums)) {
    assert.deepEqual(groups, packs.filter(row => row.collection === collection).map(row => row.group))
    assert.equal(packs.filter(row => row.collection === collection).length, 4)
  }
  for (const { group, items, shape } of packs) {
    assert.ok(['round', 'square', 'cutout'].includes(shape))
    assert.equal(Object.keys(items).length, 6)
    assert.deepEqual(catalog.stamps[group], items)
    for (const [code, title] of Object.entries(items)) {
      assert.match(code, /^[a-z0-9-]+$/)
      assert.ok(!seen.has(code), code)
      assert.ok(title.trim(), code)
      seen.add(code)
      await checkImage('public/stamps/' + code + '.webp', 480, shape !== 'cutout')
    }
  }
})

test('The three reading receipts keep their links on the paper as the sheet bends', () => {
  const mesh = new Float32Array(points * stride)
  for (const { height, rowTop, rowBottom, margin } of Object.values(designs)) {
    assert.ok(rowTop > 0 && rowTop < rowBottom && rowBottom < height)
    assert.ok(margin > 0 && margin < width / 2)
    const ratio = height / width
    bend(mesh, { feed: 1, sway: 0, lift: 0, twist: 0, flutter: 0 }, ratio)
    const end = rows * (columns + 1) * stride
    assert.ok(mesh.every(Number.isFinite))
    assert.ok(Math.abs(mesh[end + 1] - ratio) < .06)
  }
})
