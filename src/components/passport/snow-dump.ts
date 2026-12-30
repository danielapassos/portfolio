import { seededNoise, smooth } from './snow-texture'

// The first tile is loose mist. The rest have a dense core and ragged edges.
const tile = 64
const variants = 7

export function prepareDrop() {
  const sheet = new Image()
  const edge = new Image()
  sheet.src = '/images/passport/powder.png'
  edge.src = '/images/passport/snow-edge.png'
  return { sheet, edge }
}

// Measure only on entry. A line wrapping on a phone gets its own impacts,
// including the two halves of the long team name.
function landingZones(heading: HTMLElement) {
  const nodes = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  const zones: DOMRect[] = []
  let node
  while ((node = nodes.nextNode())) {
    range.selectNodeContents(node)
    for (const rect of range.getClientRects()) {
      if (rect.width > 0) zones.push(rect)
    }
  }
  return zones
}

export function landButton(button: HTMLElement) {
  button.removeAttribute('data-airborne')
  button.style.removeProperty('--flight')
}

// Measure the CSS landing spots once. Use the powder's clock and viewport
// coordinates so the buttons also track the snow during a fast scroll.
function fallingButtons(heading: HTMLElement, text: DOMRect, first: number, duration: number) {
  const links = heading.closest('section')?.querySelectorAll<HTMLElement>('a[data-spot]')
  const buttons = Array.from(links ?? [], (link, i) => {
    const rect = link.getBoundingClientRect()
    const depth = (rect.top + rect.height / 2 - text.top) / text.height
    const hit = first + duration * Math.max(0, Math.min(1, depth)) + i * 44
    const side = rect.left + rect.width / 2 < text.left + text.width / 2 ? -1 : 1
    return { link, side, hit, bottom: rect.bottom - text.top, flight: 490 + i * 24 }
  })
  for (const { link } of buttons) link.dataset.airborne = ''
  return (elapsed: number, top: number) => {
    for (const { link, side, hit, bottom, flight } of buttons) {
      const age = elapsed - hit
      if (age >= 220) {
        if (link.hasAttribute('data-airborne')) landButton(link)
        continue
      }
      const t = Math.max(0, Math.min(1, 1 + age / flight))
      const lift = 1 - t * (.18 + .82 * t)
      const bounce = Math.max(0, age / 220)
      const hop = 4 * bounce * (1 - bounce)
      const x = side * (24 * lift + 3 * hop)
      const y = -(top + bottom + 12) * lift - 12 * hop
      const turn = side * (24 * lift - 5 * hop)
      link.style.setProperty('--flight', 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + turn + 'deg)')
    }
  }
}

export function snowDump(
  powder: HTMLElement, heading: HTMLElement, tuft: HTMLCanvasElement, height: number,
  { sheet, edge }: ReturnType<typeof prepareDrop>,
) {
  const random = seededNoise(228)
  const box = powder.getBoundingClientRect()
  const text = heading.getBoundingClientRect()
  const scale = Math.min(1, text.height / 160)
  const light = document.documentElement.dataset.theme === 'dark' ? .76 : 1
  const spread = Math.max(40, Math.min(text.width * .16, 120))
  const ready = sheet.complete && sheet.naturalWidth > 0
  const duration = 310
  const first = 530
  const clumps = landingZones(heading).flatMap(line => {
    const n = Math.ceil((line.width + 24) * .92)
    return Array.from({ length: n }, () => {
      const side = random() * 2 - 1
      const x = line.left + line.width * random() + side * spread * random() ** 2
      const y = line.top - text.top + line.height * (.12 + random() ** 2 * .83)
      // Stagger the fall along the same ridges as the mask.
      const hit = first + duration * (y - 14 * Math.sin(21.5 * x / box.width)) / text.height
        + (random() - .5) * 185
      const size = scale * (1.9 + 4.2 * random() + 24 * random() ** 4)
      return {
        x, y, hit, size,
        shape: tile * (1 + Math.floor(random() * variants)),
        start: -size - random() * Math.min(150, height * .17),
        flight: 448 + 175 * random(),
        sway: (random() - .5) * 140,
        bounce: 140 + 280 * random(),
        kick: side * (15 + 92 * random()) * scale,
      }
    })
  })
  // A quick anchor jump can beat the image downloads.
  powder.style.maskImage = edge.complete && edge.naturalWidth
    ? 'url(' + edge.src + ')'
    : 'linear-gradient(#000 46%, transparent 54%)'
  powder.style.maskSize = '100% 200%'
  powder.style.maskRepeat = 'no-repeat'
  const moveButtons = fallingButtons(heading, text, first, duration)
  // The first composite of the powder can stall a frame on mobile. Use
  // the same step limit as the flurry so the whole drop cannot disappear.
  let previous = performance.now()
  let elapsed = 0
  return (ctx: CanvasRenderingContext2D, now: number, top: number) => {
    elapsed += Math.max(0, Math.min(48, now - previous))
    previous = now
    moveButtons(elapsed, top)
    const front = text.top - box.top + (elapsed - first) * text.height / duration
    const position = Math.max(0, Math.min(1, 1 - front / box.height))
    powder.style.maskPosition = 'center ' + position * 100 + '%'
    powder.style.opacity = String(smooth((elapsed - 120) / 290))
    ctx.save()
    for (const f of clumps) {
      const age = elapsed - f.hit
      if (age < -f.flight || age > f.bounce) continue
      const fall = Math.min(1, 1 + age / f.flight)
      const bounce = Math.max(0, age / f.bounce)
      // Start in the viewport and land on the moving line of text. A
      // quick scroll shouldn't pull the whole cloud up with the page.
      const drop = fall * (.18 + .82 * fall)
      const x = f.x + f.sway * (1 - fall) + f.kick * bounce * (1.6 - .6 * bounce)
      const y = f.start + (top + f.y - f.start) * drop - .0011 * f.bounce ** 2 * bounce * (1 - bounce)
      const r = f.size * (1 - .84 * Math.sqrt(bounce))
      const alpha = light * smooth(fall * 5) * (1 - smooth(bounce))
      // Fine powder trails the heavier pieces, then fans out sideways.
      if (ready && f.size > 15) {
        const cloud = f.size * (1.7 + 1.8 * bounce)
        ctx.globalAlpha = alpha * (.34 + .66 * smooth(bounce * 6))
        ctx.drawImage(sheet, 0, 0, tile, tile, x - cloud, y - cloud * (1.7 - bounce), 2 * cloud, 2 * cloud)
      }
      ctx.globalAlpha = alpha
      const blur = bounce > 0 ? 0 : fall * 2.5
      if (ready && r > 4) ctx.drawImage(sheet, f.shape, 0, tile, tile, x - r, y - r - blur, 2 * r, 2 * r + blur)
      else ctx.drawImage(tuft, x - r, y - r, 2 * r, 2 * r)
    }
    ctx.restore()
    return elapsed >= first + duration + 500
  }
}
