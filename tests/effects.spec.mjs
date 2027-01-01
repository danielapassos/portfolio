import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { test, expect } from '@playwright/test'
import { observeAudio } from './observe-audio.mjs'

// Build and run with the same environment. An ordinary build has no overlay.
if (existsSync('.env.local')) loadEnvFile('.env.local')
const opening = process.env.PORTFOLIO_OPENING_EFFECT?.trim() || 'none'
const cardPage = opening === 'none' ? '/#id' : '/'
const override = opening === 'rain' ? 'emoji' : 'rain'
const layers = page => page.locator('[data-effect]')
const played = page => page.evaluate(() => window.openings)

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.openings = []
    window.addEventListener('portfolio:home', () => { window.hydrated = true })
    new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!node.dataset?.effect) continue
          window.openings.push({
            name: node.dataset.effect,
            hidden: node.getAttribute('aria-hidden'),
            pointer: getComputedStyle(node).pointerEvents,
          })
        }
      }
    }).observe(document, { subtree: true, childList: true })
  })
})

async function visit(page, url = cardPage) {
  await page.goto(url)
  await page.waitForFunction(() => window.hydrated)
  await expect(page.getByRole('button', { name: 'Flip ID' })).toBeVisible()
}

test('only the build setting can select an entrance, and the ID stays interactive', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(value => {
    localStorage.setItem('portfolio.opening', value)
    localStorage.setItem('danizer-sound', 'off')
  }, override)
  const files = []
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', request => {
    if (request.url().includes('/sounds/')) files.push(request.url())
  })
  await visit(page, '/?effect=' + override + (opening === 'none' ? '#id' : ''))
  const expected = opening === 'none' ? [] : [{ name: opening, hidden: 'true', pointer: 'none' }]
  await expect.poll(() => played(page)).toEqual(expected)
  await expect(page.getByRole('button', { name: /^(Effects|Replay |Copy link to )/ })).toHaveCount(0)
  await expect(page.getByRole('switch', { name: /on arrival/ })).toHaveCount(0)
  const flip = page.getByRole('button', { name: 'Flip ID' })
  await flip.click()
  await expect(flip).toHaveAttribute('aria-pressed', 'true')
  await expect(layers(page)).toHaveCount(0)
  expect(await played(page)).toEqual(expected)
  expect(files).toEqual([])
  expect(errors).toEqual([])
})

test('section links and reduced motion bypass the opening', async ({ page }) => {
  await visit(page, '/#about')
  expect(await played(page)).toEqual([])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    for (const key of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, key, { get() { throw new Error('Unavailable') } })
    }
  })
  await visit(page)
  await expect(layers(page)).toHaveCount(0)
  expect(await played(page)).toEqual([])
})

if (opening === 'tunnel') {
  for (const [saved, color] of [[null, 0], ['light', 255]]) {
    test('monochrome tunnel accelerates for 3.4 s without waiting for hydration in ' + (saved ?? 'dark') + ' mode', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark' })
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      await page.addInitScript(theme => {
        if (theme) localStorage.setItem('danizer-theme', theme)
        const watch = new MutationObserver(async () => {
          const stage = document.querySelector('[data-effect="tunnel"]')
          if (!stage) return
          watch.disconnect()
          const card = document.querySelector('#visas > div')
          const animations = [...stage.getAnimations({ subtree: true }), ...card.getAnimations()]
          for (const anim of animations) anim.pause()
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 160
          const ctx = canvas.getContext('2d', { willReadFrequently: true })
          ctx.filter = getComputedStyle(stage).filter
          // A composited pixel mixes several waves. Measure each wave's
          // opacity at draw time, separately from the rendered contrast.
          const paint = stage.getContext('2d')
          const opacities = []
          const draw = paint.drawImage
          paint.drawImage = function (...args) {
            opacities.push(this.globalAlpha)
            return draw.apply(this, args)
          }
          const frames = []
          let previous
          // Sample the rendered tunnel, including the dark-mode inversion.
          for (const ms of [199, 500, 533, 1500, 1533, 2450, 2483, 2920, 3130, 3290, 3400]) {
            for (const anim of animations) anim.currentTime = ms
            await new Promise(requestAnimationFrame)
            ctx.clearRect(0, 0, 160, 160)
            ctx.drawImage(stage, 0, 0, 160, 160)
            const { data } = ctx.getImageData(0, 0, 160, 160)
            let low = 255, high = 0, grey = true, change = 0, visible = 0
            for (let i = 0; i < data.length; i += 4) {
              if (data[i + 3] > 0) visible++
              if (data[i + 3] !== 255) continue
              grey &&= data[i] === data[i + 1] && data[i] === data[i + 2]
              low = Math.min(low, data[i])
              high = Math.max(high, data[i])
              if (previous) change += Math.abs(data[i] - previous[i])
            }
            previous = data
            frames.push({ low, high, grey, visible, change: change / (160 * 160),
              opacity: Number(getComputedStyle(stage).opacity),
              scale: new DOMMatrix(getComputedStyle(card).transform).a })
          }
          paint.drawImage = draw
          window.samples = { frames, text: stage.textContent, opacities }
          for (const anim of animations) anim.finish()
        })
        watch.observe(document, { childList: true, subtree: true })
      }, saved)
      let allowScripts
      const pending = new Promise(resolve => { allowScripts = resolve })
      await page.route('**/_next/static/**/*.js*', async route => {
        await pending
        await route.continue()
      })
      try {
        await page.goto('/', { waitUntil: 'commit' })
        await page.waitForFunction(() => window.samples, null, { timeout: 10_000 })
        const { frames, text, opacities } = await page.evaluate(() => window.samples)
        expect(text).toBe('')
        expect(Math.min(...opacities)).toBeCloseTo(.93, 3)
        expect(Math.max(...opacities)).toBeCloseTo(1, 3)
        expect(frames[0]).toMatchObject({ low: color, high: color, opacity: 1 })
        for (const frame of frames.slice(1, 7)) {
          expect(frame.grey).toBe(true)
          expect(frame.visible).toBe(160 * 160)
          expect(frame.high - frame.low).toBeGreaterThan(150)
        }
        // More light crosses the viewport per frame as the camera accelerates.
        expect(frames[2].change).toBeGreaterThan(.1)
        expect(frames[4].change).toBeGreaterThan(frames[2].change)
        expect(frames[6].change).toBeGreaterThan(frames[4].change)
        expect(frames[5].scale).toBe(0)
        expect(frames[7].scale).toBeLessThan(frames[8].scale)
        expect(frames[8].scale).toBeLessThan(frames[9].scale)
        expect(frames[7].visible).toBeGreaterThan(frames[8].visible)
        expect(frames[8].visible).toBeGreaterThan(frames[9].visible)
        expect(frames.at(-1)).toMatchObject({ scale: 1, opacity: 0, visible: 0 })
        await expect(layers(page)).toHaveCount(0)
        expect(await page.evaluate(() => Boolean(window.hydrated))).toBe(false)
      } finally { allowScripts() }
      await page.waitForFunction(() => window.hydrated)
      await expect(page.getByRole('button', { name: 'Flip ID' })).toBeVisible()
      expect(await played(page)).toHaveLength(1)
      expect(errors).toEqual([])
    })
  }
  test('the tunnel gives way immediately on interaction', async ({ page }) => {
    const stamps = page.locator('#visas [role="toolbar"][aria-label="Passport stamps"]')
    for (const gesture of [() => page.keyboard.press('Escape'), () => page.mouse.click(16, 180)]) {
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(() => window.hydrated)
      await expect(layers(page)).toHaveCount(1)
      await expect(stamps).toBeAttached()
      await expect(stamps).toBeHidden()
      await gesture()
      await expect(layers(page)).toHaveCount(0, { timeout: 700 })
      await expect(page.locator('#visas > div').first()).toHaveCSS('transform', 'none')
      await page.getByRole('button', { name: 'Flip ID' }).click()
      await expect(page.getByRole('toolbar', { name: 'Passport stamps' })).toBeVisible()
    }
  })
}

if (opening !== 'none') {
  test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } })

  test('the selected scene paints, plays its cue and stops on Escape', async ({ page }) => {
    const heard = await observeAudio(page)
    const files = []
    const art = []
    page.on('request', request => {
      const match = request.url().match(/\/sounds\/(fireworks|rain|tunnel|emoji|lightning)\.mp3/)
      if (match) files.push(match[1])
      const image = request.url().match(/\/images\/passport\/(beads|storm)\.webp/)
      if (image) art.push(image[1])
    })
    // Observe the opening immediately. Waiting for all page assets can
    // miss a short scene entirely when the rest of the page loads slowly.
    await page.goto('/', { waitUntil: 'commit' })
    const layer = layers(page)
    await expect(layer).toHaveAttribute('data-effect', opening)
    const inFront = ['rain', 'emoji', 'lightning'].includes(opening)
    await Promise.all([
      expect.poll(heard).toContain((opening === 'postmarks' ? 'stamp' : opening) + '.mp3'),
      opening !== 'tunnel' && expect.poll(() => layer.evaluate((canvas, front) => {
        const card = document.querySelector('#visas > div')
        if ((Number(getComputedStyle(canvas).zIndex) > 0) !== front) return false
        const ctx = canvas.getContext('2d')
        const k = canvas.width / canvas.clientWidth
        const pixels = front
          ? ctx.getImageData(k * (card.offsetLeft + card.offsetWidth / 4), k * (card.offsetTop + card.offsetHeight / 4),
            k * card.offsetWidth / 2, k * card.offsetHeight / 2)
          : ctx.getImageData(0, 0, canvas.width, canvas.height)
        return new Uint32Array(pixels.data.buffer).some(pixel => pixel !== 0)
      }, inFront)).toBe(true),
    ])
    expect(files).toEqual(opening === 'postmarks' ? [] : [opening])
    expect(art.sort()).toEqual(opening === 'rain' ? ['beads', 'storm'] : opening === 'lightning' ? ['storm'] : [])
    await page.keyboard.press('Escape')
    await expect(layer).toHaveCount(0)
  })

  if (opening !== 'postmarks') {
    test('a late sound download cannot outlive its scene', async ({ page }) => {
      const heard = await observeAudio(page)
      let release
      const waiting = new Promise(resolve => { release = resolve })
      const file = '/sounds/' + opening + '.mp3'
      const response = page.waitForResponse(r => r.url().endsWith(file))
      await page.route('**' + file, async route => {
        await waiting
        await route.continue()
      })
      try {
        await visit(page)
        await expect.poll(() => played(page)).toHaveLength(1)
        await expect(layers(page)).toHaveCount(0)
      } finally { release() }
      await (await response).finished()
      await page.getByRole('button', { name: 'Flip ID' }).click()
      await expect.poll(heard).toContain('flip.mp3')
      expect(await heard()).not.toContain(opening + '.mp3')
    })
  }
}
