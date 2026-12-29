import { test, expect } from '@playwright/test'

// Use real Web Audio with autoplay granted. The unit tests cover a suspended
// context that can only resume in the first user gesture.
test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } })

test('a fresh reload plays the card and the first snow drop before any click', async ({ page }) => {
  await page.addInitScript(() => {
    const files = new WeakMap()
    const read = Response.prototype.arrayBuffer
    const decode = BaseAudioContext.prototype.decodeAudioData
    const start = AudioBufferSourceNode.prototype.start
    window.effects = []
    Response.prototype.arrayBuffer = async function () {
      const bytes = await read.call(this)
      // Exercise a cold load beyond the normal 300 ms window for hover effects.
      if (this.url.endsWith('/foil.mp3')) await new Promise(resolve => setTimeout(resolve, 450))
      files.set(bytes, this.url.split('/').pop())
      return bytes
    }
    BaseAudioContext.prototype.decodeAudioData = async function (bytes) {
      const audio = await decode.call(this, bytes)
      files.set(audio, files.get(bytes))
      return audio
    }
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.context.state === 'running') window.effects.push(files.get(this.buffer))
      return start.apply(this, args)
    }
  })
  const heard = () => page.evaluate(() => window.effects)
  await page.goto('/')
  await expect.poll(heard).toContain('foil.mp3')
  await page.reload()
  await expect.poll(heard).toEqual(['foil.mp3'])
  await page.waitForFunction(() => document.querySelector('#snow [data-layer=bio] canvas')?.style.opacity === '1')
  await page.locator('#snow h1').scrollIntoViewIfNeeded()
  await expect.poll(heard, { timeout: 10000 }).toContain('snow.mp3')
})

test('muted reloads skip audio requests and the first tap can turn sound back on', async ({ page }) => {
  await page.goto('/')
  const speaker = page.getByRole('button', { name: 'Sound effects' })
  await speaker.click()
  await expect(speaker).toHaveAttribute('aria-pressed', 'false')
  const files = []
  page.on('request', request => {
    if (request.url().includes('/sounds/')) files.push(request.url())
  })
  await page.reload()
  await expect(speaker).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Flip ID' }).click()
  expect(files).toEqual([])
  await speaker.click()
  await expect(speaker).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => files.some(path => path.endsWith('/tick.mp3'))).toBe(true)
})
