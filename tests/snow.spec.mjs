import { expect, test } from '@playwright/test'

const layer = '#snow [data-layer="bio"]'

async function settle(page, width, scrollTop) {
  await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), scrollTop)
  await page.waitForFunction(({ layer, width }) => {
    const powder = document.querySelector(layer)
    const canvas = powder?.querySelector('canvas')
    return canvas?.width === width && canvas.style.opacity === '1' &&
      powder.style.opacity === '1' && !powder.style.mask
  }, { layer, width })
}

async function stroke(page, fromX, toX, y) {
  await page.mouse.move(fromX, y)
  await page.mouse.down()
  await page.mouse.move(toX, y, { steps: 26 })
  await page.mouse.up()
}

test('one more pixel triggers the final gust', async ({ page }) => {
  await page.goto('/#id')
  await page.waitForFunction(selector => document.querySelector(selector + ' canvas')?.width === 1440 &&
    document.querySelector(selector + ' canvas').style.opacity === '1', layer)
  await settle(page, 1440, 721)

  // A regression fixture for this bio, viewport and font. If you change
  // the copy, measure the new text with a Range before updating the path.
  await stroke(page, 185, 555, 372)
  await stroke(page, 70, 649, 413)
  await stroke(page, 205, 379, 442)

  // 59 non-space characters × 2 points. 10 / 118 is above 8%.
  await expect(page.locator('#snow')).toHaveAttribute('data-covered', 'true')
  await expect(page.locator(layer)).not.toHaveAttribute('data-clearing')
  // Catch the upper sample on the e in OpenAI. 9 / 118 is below 8%.
  await page.mouse.click(380, 442)
  await expect(page.locator('#snow')).toHaveAttribute('data-covered', 'false')
})

// Hold only the worker's finished pixels. The preview, layout, brush
// and full-resolution replay all run through the application's real code.
function holdSnow() {
  const deferred = []
  window.Worker = class extends Worker {
    get onmessage() { return super.onmessage }
    set onmessage(listener) {
      if (!listener) { super.onmessage = null; return }
      super.onmessage = event => {
        const deliver = () => listener.call(this, event)
        if (event.data instanceof ImageData) deferred.push(deliver)
        else deliver()
      }
    }
  }
  window.snowTest = {
    ready: () => deferred.length > 0,
    release: () => deferred.splice(0).forEach(deliver => deliver()),
  }
}

async function sample(page, y) {
  return page.locator(layer + ' canvas').first().evaluate((canvas, y) => {
    const bounds = canvas.getBoundingClientRect()
    const context = canvas.getContext('2d')
    const row = Math.floor((y - bounds.top) * canvas.height / bounds.height)
    return [.205, .5, .795].map(fraction =>
      context.getImageData(Math.floor(canvas.width * fraction), row, 1, 1).data[3])
  }, y)
}

for (const [width, height, preview] of [[720, 900, 360], [390, 844, 260]]) {
  test('two swipes keep their gap at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.addInitScript(holdSnow)
    await page.goto('/#id')
    await page.waitForFunction(() => window.snowTest.ready())
    const box = await page.locator('#snow h1').boundingBox()
    const top = Math.round(box.y + box.height / 2 - height * .46)
    await settle(page, preview, top)
    const y = Math.round(box.y + box.height / 2 - top)

    await stroke(page, width * .125, width * .30, y)
    await stroke(page, width * .70, width * .875, y)
    const before = await sample(page, y)
    await page.evaluate(() => window.snowTest.release())
    await settle(page, width * 2, top)
    const after = await sample(page, y)
    for (const [left, middle, right] of [before, after]) {
      expect(left).toBeLessThan(25)
      expect(middle).toBeGreaterThan(60)
      expect(right).toBeLessThan(25)
    }
  })
}
