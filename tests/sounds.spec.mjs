import { test, expect } from '@playwright/test'
import { observeAudio } from './observe-audio.mjs'

// The companion sound-start tests exercise a fresh browser that blocks autoplay.
test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } })

test('a fresh reload plays the card and the first snow drop before any click', async ({ page }) => {
  // A cold download can outlast the old 1500 ms cutoff for the first cue.
  const heard = await observeAudio(page, 1950)
  const loading = page.waitForResponse(response => response.url().endsWith('/sounds/foil.mp3'))
  await page.goto('/#id', { waitUntil: 'domcontentloaded' })
  await loading
  // An early hover shares the opening sound while the file is decoding.
  await page.locator('[aria-describedby="card-content"]').hover()
  await expect.poll(heard, { timeout: 10000 }).toEqual(['foil.mp3'])
  await page.mouse.move(5, 5)
  await page.reload()
  await expect.poll(heard, { timeout: 10000 }).toEqual(['foil.mp3'])
  await page.waitForFunction(() => document.querySelector('#snow [data-layer=bio] canvas')?.style.opacity === '1')
  await page.locator('#snow h1').scrollIntoViewIfNeeded()
  await expect.poll(heard, { timeout: 10000 }).toContain('snow.mp3')
})

test('a tiny scroll before the first measurement keeps the snow drop armed', async ({ page }) => {
  const heard = await observeAudio(page)
  // Hold only the initial layout of the falling snow. A browser restoring
  // the page can scroll a few pixels before this measurement arrives.
  await page.addInitScript(() => {
    let held = true
    window.ResizeObserver = class extends ResizeObserver {
      constructor(callback) {
        super((entries, observer) => {
          if (held && entries.some(entry => entry.target.matches('canvas[data-bio="true"]'))) {
            window.measureSnow = () => {
              held = false
              callback(entries, observer)
            }
          } else callback(entries, observer)
        })
      }
    }
  })
  await page.goto('/#id')
  await page.waitForFunction(() => Boolean(window.measureSnow))
  await expect.poll(heard).toContain('foil.mp3')
  await page.evaluate(async () => {
    const moved = new Promise(resolve => window.addEventListener('scroll', resolve, { once: true }))
    window.scrollTo({ top: window.scrollY === 2 ? 3 : 2, behavior: 'instant' })
    await moved
    window.measureSnow()
  })
  const layer = page.locator('#snow [data-layer=bio]')
  await expect(layer).not.toHaveCSS('opacity', '1')
  await page.waitForFunction(() => document.querySelector('#snow [data-layer=bio] canvas')?.style.opacity === '1')
  await page.mouse.wheel(0, 630)
  await expect.poll(heard, { timeout: 10000 }).toContain('snow.mp3')
})

test('muted reloads skip audio requests and the first tap can turn sound back on', async ({ page }) => {
  await page.goto('/#id')
  const speaker = page.getByRole('button', { name: 'Sound effects' })
  await expect(speaker).toHaveAttribute('aria-pressed', 'true')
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
