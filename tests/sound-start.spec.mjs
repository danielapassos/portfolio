import { test, expect } from '@playwright/test'
import { observeAudio } from './observe-audio.mjs'

test.use({
  launchOptions: { args: ['--autoplay-policy=document-user-activation-required'] },
  isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 },
})

async function visit(page) {
  const heard = await observeAudio(page)
  const speaker = page.getByRole('button', { name: 'Sound effects' })
  const ready = page.waitForResponse(response => response.url().endsWith('/sounds/foil.mp3'))
  await page.goto('/#id')
  await ready
  await expect(speaker).toHaveAttribute('title', 'Start sound effects')
  await expect(speaker).toHaveAttribute('aria-pressed', 'false')
  return { speaker, heard }
}

test('the first speaker tap starts blocked playback instead of saving mute', async ({ page }) => {
  const { speaker, heard } = await visit(page)
  await speaker.tap()
  await expect(speaker).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(heard).toEqual(['tick.mp3'])
  expect(await page.evaluate(() => localStorage.getItem('danizer-sound'))).toBe('on')
  await page.getByRole('button', { name: 'Flip ID' }).tap()
  await expect.poll(heard).toEqual(['tick.mp3', 'flip.mp3'])
  await speaker.tap()
  await expect(speaker).toHaveAttribute('aria-pressed', 'false')
  expect(await page.evaluate(() => localStorage.getItem('danizer-sound'))).toBe('off')
})

test('a tap in open space plays the visible ID entrance once', async ({ page }) => {
  const { speaker, heard } = await visit(page)
  await page.touchscreen.tap(20, 150)
  await expect(speaker).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(heard).toEqual(['foil.mp3'])
  await page.touchscreen.tap(20, 150)
  await page.getByRole('button', { name: 'Flip ID' }).tap()
  await expect.poll(heard).toEqual(['foil.mp3', 'flip.mp3'])
})

test('the first ID tap plays one flip without a duplicate entrance', async ({ page }) => {
  const { heard } = await visit(page)
  await page.locator('[aria-describedby="card-content"]').tap()
  await expect.poll(heard).toContain('flip.mp3')
  // A slow audio wake drops the older foil after 300 ms. When it plays,
  // it should precede the flip and never repeat as a separate entrance.
  const effects = await heard()
  expect([['flip.mp3'], ['foil.mp3', 'flip.mp3']]).toContainEqual(effects)
})

test('starting sound below the ID skips the entrance and earlier scroll effects', async ({ page }) => {
  const { speaker, heard } = await visit(page)
  const card = page.locator('[aria-describedby="card-content"]')
  await page.mouse.wheel(0, 1600)
  await expect(card).not.toBeInViewport()
  await expect(speaker).toHaveAttribute('aria-pressed', 'false')
  await page.touchscreen.tap(5, 120)
  await expect(speaker).toHaveAttribute('aria-pressed', 'true')
  const effects = await heard()
  expect(effects).not.toContain('foil.mp3')
  expect(effects).not.toContain('snow.mp3')
})
