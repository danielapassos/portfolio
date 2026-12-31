import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { test, expect } from '@playwright/test'
import { observeAudio } from './observe-audio.mjs'

// Build and run with the same environment. An ordinary build has no overlay.
if (existsSync('.env.local')) loadEnvFile('.env.local')
const opening = process.env.PORTFOLIO_OPENING_EFFECT?.trim() || 'none'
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

async function visit(page, url = '/') {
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
  await visit(page, '/?effect=' + override)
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
  for (const [saved, color] of [[null, 'rgb(0, 0, 0)'], ['light', 'rgb(255, 255, 255)']]) {
    test('monochrome tunnel reaches the page in 400 ms before hydration in ' + (saved ?? 'dark') + ' mode', async ({ page }) => {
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
          const plane = stage.firstElementChild
          await plane.decode()
          const canvas = document.createElement('canvas')
          canvas.width = plane.naturalWidth
          canvas.height = plane.naturalHeight
          const ctx = canvas.getContext('2d')
          ctx.filter = getComputedStyle(plane).filter
          ctx.drawImage(plane, 0, 0)
          const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
          let low = 255, high = 0, grey = true
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] !== 255) continue
            grey &&= data[i] === data[i + 1] && data[i] === data[i + 2]
            low = Math.min(low, data[i])
            high = Math.max(high, data[i])
          }
          const frames = [199, 240, 260, 300, 340, 365, 400].map(ms => {
            for (const anim of animations) anim.currentTime = ms
            const cover = getComputedStyle(stage.lastElementChild)
            const scale = new DOMMatrix(getComputedStyle(plane).transform)
            return [cover.backgroundColor, Number(cover.opacity), Number(getComputedStyle(stage).opacity),
              Math.hypot(scale.a, scale.b), new DOMMatrix(getComputedStyle(card).transform).a]
          })
          window.samples = { frames, low, high, grey, text: stage.textContent }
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
        const { frames, low, high, grey, text } = await page.evaluate(() => window.samples)
        expect(text).toBe('')
        expect(grey).toBe(true)
        // The browser can round one channel level inward when inverting the texture.
        expect(low).toBeGreaterThanOrEqual(saved ? 204 : 13)
        expect(high).toBeLessThanOrEqual(saved ? 242 : 51)
        expect(high - low).toBeGreaterThanOrEqual(37)
        expect(frames[0].slice(0, 3)).toEqual([color, 1, 1])
        for (const frame of frames.slice(1, -1)) expect(frame.slice(1, 3)).toEqual([0, 1])
        expect(frames.at(-1)[2]).toBe(0)
        expect(frames[2][4]).toBeLessThan(frames[3][4])
        expect(frames[3][4]).toBeLessThan(frames[4][4])
        expect(frames.at(-1)[4]).toBe(1)
        expect(frames[4][3] / frames[3][3]).toBeGreaterThan(frames[2][3] / frames[1][3])
        await expect(layers(page)).toHaveCount(0)
        expect(await page.evaluate(() => Boolean(window.hydrated))).toBe(false)
      } finally { allowScripts() }
      await page.waitForFunction(() => window.hydrated)
      await expect(page.getByRole('button', { name: 'Flip ID' })).toBeVisible()
      expect(await played(page)).toHaveLength(1)
      expect(errors).toEqual([])
    })
  }
} else if (opening !== 'none') {
  test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } })

  test('the selected scene paints, plays its cue and stops on Escape', async ({ page }) => {
    const heard = await observeAudio(page)
    const files = []
    page.on('request', request => {
      const match = request.url().match(/\/sounds\/(fireworks|rain|tunnel|emoji|lightning)\.mp3/)
      if (match) files.push(match[1])
    })
    await visit(page)
    const layer = layers(page)
    await expect(layer).toHaveAttribute('data-effect', opening)
    await expect.poll(heard).toContain((opening === 'postmarks' ? 'stamp' : opening) + '.mp3')
    await expect.poll(() => layer.evaluate(canvas => {
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      return new Uint32Array(data.buffer).some(pixel => pixel !== 0)
    })).toBe(true)
    expect(files).toEqual(opening === 'postmarks' ? [] : [opening])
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
