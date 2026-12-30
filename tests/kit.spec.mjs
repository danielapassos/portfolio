import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import sharp from 'sharp'

const button = (page, name) => page.getByRole('button', { name, exact: true })
test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', deviceScaleFactor: 1 })

test('a visitor can pin any ID, reload, and switch shuffle back on', async ({ page }) => {
  await page.goto('/')
  const menu = button(page, 'Card settings')
  const toggle = page.getByRole('switch', { name: 'Shuffle on refresh' })
  await menu.click()
  if (await toggle.getAttribute('aria-checked') === 'false') await toggle.click()
  await toggle.click()
  const first = await page.locator('html').getAttribute('data-card')
  await expect(toggle).toHaveAttribute('aria-checked', 'false')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-card', first)
  await menu.click()
  for (const [id, name] of [['ltu', 'Lithuanian ID'], ['rg', 'Classic Brazilian RG'], ['cin', 'Brazilian CIN'], ['classic', 'Engraved ID']]) {
    await button(page, name).click()
    await expect(page.locator('html')).toHaveAttribute('data-card', id)
    await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true')
  }
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-card', 'classic')
  await menu.click()
  await toggle.click()
  await toggle.press('Escape')
  await expect(menu).toBeFocused()
  const round = ['classic']
  for (let i = 0; i < 3; i++) {
    await page.reload()
    round.push(await page.locator('html').getAttribute('data-card'))
  }
  expect(new Set(round)).toEqual(new Set(['classic', 'ltu', 'cin', 'rg']))
  await page.reload()
  await expect(page.locator('html')).not.toHaveAttribute('data-card', round.at(-1))
  await menu.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
})

test('travel, club and vintage stamps work together on a postcard', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Flip ID').click()
  const stamps = page.getByRole('toolbar', { name: 'Passport stamps' }).getByRole('button')
  for (const id of ['Clubs', 'Vintage']) {
    await button(page, id).click()
    await expect(stamps).toHaveCount(24)
    await stamps.first().press('ArrowDown')
    await expect(stamps.nth(6)).toBeFocused()
  }
  await button(page, 'Travel').click()
  await expect(stamps).toHaveCount(23)
  await page.goto('/projects/postcard-studio')
  await button(page, 'Add Austria').waitFor()
  await button(page, 'Clubs').click()
  await button(page, 'Add 1T Token Club').press('Enter')
  await button(page, 'Next stamps').click()
  await button(page, 'Add Napa Valley').click()
  await button(page, 'Next stamps').click()
  await button(page, 'Add Cat Person').click()
  await button(page, 'Vintage').click()
  await button(page, 'Add Main Branch').click()
  await expect(page.locator('[data-stamp]')).toHaveCount(7)
  for (const name of ['1T Token Club', 'Napa Valley', 'Cat Person', 'Main Branch']) {
    await expect(button(page, name + ' stamp')).toBeVisible()
  }
  const download = page.waitForEvent('download')
  await button(page, 'Save PNG').click()
  const png = sharp(await (await download).path())
  const meta = await png.metadata()
  expect([meta.width, meta.height]).toEqual([1683, 935])
  await button(page, 'Reset').click()
  await expect(page.locator('[data-stamp]')).toHaveCount(3)
})

test('every receipt exports at print resolution with no visitor photo controls', async ({ page }) => {
  await page.goto('/#receipt')
  const printer = page.locator('#receipt')
  for (const [id, height] of [['violet', 576], ['portrait', 722], ['pocket', 706]]) {
    await printer.locator('input[value=' + id + ']').locator('..').click()
    await expect(printer.locator('[data-live]')).toHaveCount(1, { timeout: 15000 })
    await expect(printer.locator('input[type=file]')).toHaveCount(0)
    await expect(printer).not.toContainText(/Add photo|Change photo|Remove photo|Local preview/)
    await expect(printer.getByRole('region', { name: 'Reading receipt' }).getByRole('link')).toHaveCount(3)
    const download = page.waitForEvent('download')
    await button(page, 'Save receipt as PNG').click()
    const file = await download
    expect(file.suggestedFilename()).toBe('receipt-' + id + '.png')
    const meta = await sharp(await file.path()).metadata()
    expect([meta.width, meta.height]).toEqual([1200, height * 3])
  }
})

test('the asset kit deep-links, saves the original file and works offline', async ({ page }) => {
  await page.goto('/kit/index.html#buttons/planet')
  await expect(page.locator('#name')).toHaveText('Planet')
  await page.locator('#stamps').click()
  await button(page, 'Off the clock').click()
  await button(page, 'Cat Person').click()
  await expect(page).toHaveURL(/#stamps\/cat-person$/)
  const download = page.waitForEvent('download')
  await page.locator('#download').click()
  const bytes = await readFile(await (await download).path())
  expect(bytes.equals(await readFile('public/stamps/cat-person.webp'))).toBe(true)
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.goto(pathToFileURL(resolve('public/kit/index.html')).href + '#buttons/flower')
  await button(page, 'Copy HTML').click()
  await expect(page.locator('#snippet')).toHaveValue(/button-3d.+\n.+flower\.webp/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})
