import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const button = (page, name) => page.getByRole('button', { name, exact: true })

test('changing the face keeps the sticker and the same 23 stamps', async ({ page }) => {
  await page.goto('/#id')
  await expect(page.locator('html')).toHaveAttribute('data-card', /^(ltu|rg|cin|classic)$/)
  await button(page, 'Stickers').click()
  await button(page, 'Airplane').press('Enter')
  await button(page, 'Close stickers').press('Enter')
  const sticker = button(page, 'Peel off Airplane sticker')
  const flip = button(page, 'Flip ID')
  for (const [edition, label] of [['rg', 'Classic Brazilian'], ['cin', 'Contemporary Brazilian'], ['ltu', 'Lithuanian'], ['classic', 'Engraved ID']]) {
    await page.evaluate(id => { document.documentElement.dataset.card = id }, edition)
    await expect(page.locator('[aria-describedby="card-content"]')).toHaveAccessibleDescription(new RegExp(label))
    await expect(sticker).toBeVisible()
    await flip.press('Enter')
    const stamps = page.getByRole('toolbar', { name: 'Passport stamps' }).getByRole('button')
    await expect(stamps).toHaveCount(23)
    await stamps.first().press('ArrowRight')
    await expect(stamps.nth(1)).toBeFocused()
    await expect(stamps.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Escape')
    await expect(stamps.nth(1)).toHaveAttribute('aria-pressed', 'false')
    await flip.press('Enter')
  }
  await page.reload()
  await sticker.press('Enter')
  await expect(sticker).toHaveCount(0)
  await page.reload()
  await expect(button(page, 'Stickers')).toBeVisible()
  await expect(sticker).toHaveCount(0)
})

test('the homepage links to the open-source repo and keeps the speaker in the footer', async ({ page }) => {
  await page.goto('/#id')
  const header = page.getByRole('banner')
  const footer = page.getByRole('contentinfo')
  const fork = header.getByRole('link', { name: 'Fork portfolio on GitHub' })
  for (const link of [fork, footer.getByRole('link', { name: 'Fork portfolio' })]) {
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', 'https://github.com/danielapassos/portfolio')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
  }
  await expect(header.getByRole('button', { name: 'Sound effects' })).toHaveCount(0)
  await expect(footer.getByRole('button', { name: 'Sound effects' })).toBeVisible()
})

test('a phone can mute, skip the animation and clear the snow', async ({ browser, baseURL }) => {
  const page = await browser.newPage({
    baseURL, viewport: { width: 390, height: 844 }, hasTouch: true,
    isMobile: true, reducedMotion: 'reduce',
  })
  try {
    await page.goto('/#id')
    const audio = button(page, 'Sound effects')
    await page.waitForFunction(() => document.querySelector('#snow canvas')?.style.opacity === '1')
    await button(page, 'Flip ID').tap()
    await expect(audio).toHaveAttribute('aria-pressed', 'true')
    await audio.tap()
    await expect(audio).toHaveAttribute('aria-pressed', 'false')
    await page.reload()
    await expect(audio).toHaveAttribute('aria-pressed', 'false')
    const clear = button(page, 'Clear snow')
    await clear.scrollIntoViewIfNeeded()
    await expect(button(page, 'Make the skier do a backflip')).toBeHidden()
    await clear.tap()
    await expect(page.locator('#snow')).toHaveAttribute('data-covered', 'false')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  } finally {
    await page.close()
  }
})

test('the reading receipt links to a working funnel and a persistent checklist', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#receipt')
  const rows = page.getByRole('region', { name: 'Reading receipt' }).getByRole('link')
  await expect(rows).toHaveCount(3)
  await rows.first().press('Enter')
  await expect(page.locator('#funnel input[type=radio]')).toHaveCount(5)
  await page.goBack()
  await rows.last().press('Enter')
  const task = page.getByRole('checkbox').first()
  await task.check()
  await page.reload()
  await expect(task).toBeChecked()
  await button(page, 'Reset').click()
  await expect(task).not.toBeChecked()
})

test('Postcard Studio exports a full-size local PNG', async ({ page }) => {
  await page.goto('/projects/postcard-studio')
  await button(page, 'Add Austria').press('Enter')
  await expect(button(page, 'Austria stamp')).toBeVisible()
  await button(page, 'Undo').click()
  await expect(button(page, 'Austria stamp')).toHaveCount(0)
  await button(page, 'Redo').click()
  const download = page.waitForEvent('download')
  await button(page, 'Save PNG').click()
  const png = await readFile(await (await download).path())
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1683, 935])
})
