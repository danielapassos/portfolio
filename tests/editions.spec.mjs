import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { editions } from '../src/components/editions/selection.ts'
import writing from '../src/content/writing.json' with { type: 'json' }
import archive from '../src/content/lead-devrel.json' with { type: 'json' }

if (existsSync('.env.local')) loadEnvFile('.env.local')
const mode = process.env.PORTFOLIO_EDITION?.trim() || 'rotate'
const effect = process.env.PORTFOLIO_OPENING_EFFECT?.trim() || 'none'
test.skip(mode !== 'rotate' || effect !== 'none', 'Use the rotating build without a fixed opening for this suite.')
test.use({ reducedMotion: 'reduce', deviceScaleFactor: 1, viewport: { width: 1280, height: 820 } })

// Exercise the real draw, leaving the layout under test as the final unseen one.
async function visit(page, edition) {
  await page.addInitScript(previous => {
    localStorage.setItem('portfolio.editions.v1', previous)
    localStorage.setItem('danizer-sound', 'off')
  }, editions.filter(id => id !== edition).join(','))
  await page.goto('/?edition=original')
  await expect(page.locator('[data-layout="' + edition + '"]')).toBeVisible()
  await expect(page.locator('#visas, #snow, [data-effect], .new-year-fireworks')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveAttribute('data-card', /.+/)
}

test('fresh visits use a full round and do not spend a second draw on hydration', async ({ page }) => {
  test.setTimeout(120_000)
  const seen = new Set()
  let previous
  for (let i = 0; i <= editions.length; i++) {
    await page.goto('/')
    const which = await page.locator('html').getAttribute('data-edition')
    expect(which).not.toBe(previous)
    expect(editions).toContain(which)
    if (i < editions.length) {
      expect(seen.has(which)).toBe(false)
      seen.add(which)
    }
    if (which === 'original') await expect(page.getByRole('button', { name: 'Flip ID' })).toBeVisible()
    else await expect(page.locator('[data-layout="' + which + '"]')).toBeVisible()
    const note = page.getByText('Refresh page to test another skin for this site :)', { exact: true })
    await expect(note).toBeVisible()
    await expect(note).toHaveCSS('font-size', '8px')
    await expect(note).toHaveCSS('font-family', /Inter/i)
    if (which === 'terminal') await expect(note).toHaveCSS('color', 'rgb(131, 255, 153)')
    else await expect(note).toHaveCSS('color', 'rgb(108, 103, 105)')
    const draws = await page.evaluate(() => localStorage.getItem('portfolio.editions.v1').split(','))
    expect(draws.length).toBe(1 + i % editions.length)
    previous = which
  }
})

const stories = [...writing, ...archive]
const hrefs = stories.map(s => '/writing/' + s.slug)
const linksIn = locator => locator.evaluateAll(nodes => nodes.map(link => link.getAttribute('href')))

test('the computer has four disclosures, the entire reading list and all jobs on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 690 })
  await visit(page, 'terminal')
  const monitor = page.locator('[data-layout=terminal]')
  const panel = name => monitor.getByRole('button', { name, exact: true })
  await expect(monitor).toHaveAttribute('data-ready', 'true')
  await expect(monitor).not.toContainText('I lead Developer')
  await expect(monitor).toHaveCSS('font-size', '11px')
  await expect(monitor.locator('[aria-expanded=true]')).toHaveCount(1)
  await expect(panel('Recent writing')).toHaveAttribute('aria-expanded', 'true')
  const links = monitor.locator('a[href^="/writing/"]')
  expect(await linksIn(links)).toEqual(hrefs)
  await panel('Recent writing').click()
  await expect(links).toHaveCount(0)
  await panel('Work history').click()
  await expect(monitor.locator('dt')).toHaveCount(8)
  await expect(monitor.locator('dt').first()).toHaveText('OpenAI')
  await expect(monitor.locator('dt').last()).toHaveText('Reebok CrossFit')
  await expect(monitor.locator('dd').last()).toBeInViewport()
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(monitor.locator('dd').last()).toBeInViewport()
  const menu = await panel('Contact').boundingBox()
  expect((await monitor.locator('dt').first().boundingBox()).x).toBeGreaterThan(menu.x + menu.width)
  await page.setViewportSize({ width: 393, height: 690 })
  await page.keyboard.press('1')
  await expect(panel('Work history')).toHaveAttribute('aria-expanded', 'false')
  await page.keyboard.press('3')
  await expect(panel('Recent writing')).toBeFocused()
  await links.first().click()
  await expect(page).toHaveURL(/\/writing\//)
  await page.goBack()
  await expect(panel('Recent writing')).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('4')
  await expect(monitor.getByRole('link', { name: 'LinkedIn' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(monitor.locator('[aria-expanded=true]')).toHaveCount(0)
  await page.keyboard.press('2')
  const activity = monitor.getByRole('slider', { name: 'Daily GitHub contributions' })
  await expect(activity).toBeInViewport({ ratio: .99 })
  const cells = activity.locator('[data-level]')
  const days = await cells.count()
  expect(days).toBeGreaterThanOrEqual(364)
  expect(days).toBeLessThanOrEqual(378)
  await expect(monitor.locator('time')).toHaveCount(0)
  await expect(monitor).not.toContainText(/\d{4}-\d\d-\d\d/)
  await expect(monitor.locator('figcaption')).toContainText('contributions')
  await activity.press('Home')
  await expect(cells.first()).toHaveAttribute('data-active', 'true')
  await activity.press('ArrowRight')
  await expect(cells.nth(7)).toHaveAttribute('data-active', 'true')
  await expect(activity).toHaveAttribute('aria-valuetext', /^\d+ contributions?$/)
  await expect(monitor.locator('figcaption span')).toHaveText(/^\d+ contributions?$/)
  await expect(monitor.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', /^https:\/\/github\.com\//)
  await monitor.getByRole('link', { name: 'Passport stamps' }).click()
  await expect(page.getByRole('button', { name: 'Flip ID' })).toHaveAttribute('aria-pressed', 'true')
})
