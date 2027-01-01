import { test, expect } from '@playwright/test'

// Force only the test browser into a known range. Keep natural variation for
// the other effects, then restore normal random values after the initial draw.
async function visit(page, lucky) {
  await page.addInitScript(lucky => {
    const random = Math.random
    Math.random = () => lucky ? random() * .16 : .25 + random() * .75
    window.restoreDraw = () => { Math.random = random }
  }, lucky)
  await page.goto('/#id')
  await page.waitForFunction(() => document.querySelector('#snow canvas')?.style.opacity === '1')
  await page.evaluate(() => window.restoreDraw())
}

const shortcuts = page => page.getByRole('navigation', { name: 'Snow shortcuts' })

async function showSnow(page) {
  await page.evaluate(() =>
    document.getElementById('about').scrollIntoView({ block: 'center', behavior: 'instant' }))
  // The snow clock advances at most 48 ms per frame. A busy runner can
  // take longer than five seconds to draw the full sequence.
  await expect(page.locator('#about')).not.toHaveAttribute('data-snow-drop', { timeout: 15_000 })
}

test('a quiet visit loads no shortcut artwork', async ({ page }) => {
  const artwork = []
  page.on('request', request => {
    if (/\/(images\/buttons|buttons\/icons)\//.test(request.url())) artwork.push(request.url())
  })
  await visit(page, false)
  await showSnow(page)
  await expect(shortcuts(page)).toHaveCount(0)
  expect(artwork).toEqual([])
})

test('the About shortcut falls with the powder, lands and clears the bio', async ({ page }) => {
  await visit(page, true)
  const about = shortcuts(page).getByRole('link', { name: 'About' })
  await expect(about).toHaveCSS('opacity', '0')
  const landing = await about.getAttribute('style')
  await about.evaluate(link => {
    window.flight = []
    const observer = new MutationObserver(() => {
      if (link.hasAttribute('data-airborne')) {
        window.flight.push([getComputedStyle(link).transform, getComputedStyle(link).pointerEvents])
      } else if (window.flight.length) observer.disconnect()
    })
    observer.observe(link, { attributes: true })
  })
  await showSnow(page)
  expect(await page.evaluate(() => window.flight.some(([transform, events]) =>
    transform !== 'none' && events === 'none'))).toBe(true)
  await expect(about).toHaveAttribute('style', landing)
  await expect(about).toHaveCSS('pointer-events', 'auto')
  await about.press('Enter')
  await expect(page.locator('#snow')).toHaveAttribute('data-covered', 'false')
  await expect(about).toHaveAttribute('style', landing)
})

test('reduced motion puts shortcuts at their destinations immediately', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await visit(page, true)
  const button = shortcuts(page).getByRole('link', { name: 'About' })
  await expect(button).toHaveCSS('opacity', '1')
  await showSnow(page)
  await expect(button).toHaveCSS('transform', 'none')
  await expect(button).not.toHaveAttribute('data-airborne')
  await expect(button).toHaveCSS('pointer-events', 'auto')
  await button.click()
  await expect(page.locator('#snow')).toHaveAttribute('data-covered', 'false')
})
