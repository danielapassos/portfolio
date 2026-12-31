// Check the editorial data that is rendered as HTML, including links between
// issues. Raw newsletters and subscriber exports never belong in src/content.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { configuredEffect, durations } from '../src/components/effects/catalog.ts'
import { cardScript, cardStorage, cardVisit, defaultCard, editions, roundStorage } from '../src/components/passport/card-edition.ts'
import { spread } from '../src/components/passport/stamp-layout.ts'
import { cardRatio, designs, initial, position, restore, sheet } from '../src/components/passport/sticker-layout.ts'
import { ticket } from '../src/components/receipt/ticket.ts'
import { bend, columns, points, rows, sheetRatio, stride, stub, triangles, visibleFeed } from '../src/components/receipt/ribbon.ts'
import { pickSnowLinks } from '../src/lib/shortcuts.ts'
import { canMeasure, cleanEvent, linkDetails } from '../src/lib/analytics.ts'
import {
  disableSounds, enableSounds, playSound, soundPreference, soundRunning,
  subscribeSoundOutput, syncSoundOutput, wakeSounds,
} from '../src/lib/sounds.ts'

const content = name => JSON.parse(readFileSync(new URL('../src/content/' + name + '.json', import.meta.url), 'utf8'))
const originals = content('writing')
const posts = [...originals, ...content('lead-devrel')]
const slugs = new Set(posts.map(post => post.slug))

test('the build chooses one known opening or keeps the ordinary ID entrance', () => {
  for (const value of [undefined, '', '   ', 'none']) assert.equal(configuredEffect(value), null)
  for (const name of Object.keys(durations)) assert.equal(configuredEffect(' ' + name + ' '), name)
  for (const value of ['constructor', 'toString', 'rain,emoji', 'unknown']) {
    assert.throws(() => configuredEffect(value), /PORTFOLIO_OPENING_EFFECT/)
  }
  assert.equal(durations.tunnel, 3400)
  assert.equal(durations.emoji, 2500)
  assert.equal(durations.fireworks, 2500)
})

test('PostHog only runs on the portfolio and respects privacy signals', () => {
  assert.ok(canMeasure('danizer.es'))
  assert.ok(canMeasure('www.danizer.es'))
  for (const host of ['localhost', 'preview.vercel.app', 'preview.danizer.es', 'www.danizer.es.example.org']) {
    assert.equal(canMeasure(host), false)
  }
  assert.equal(canMeasure('danizer.es', '1'), false)
  assert.equal(canMeasure('danizer.es', 'yes'), false)
  assert.equal(canMeasure('www.danizer.es', null, true), false)
})

test('Link events distinguish public destinations without sharing arbitrary fragments or downloads', () => {
  const click = href => linkDetails(new URL(href, 'https://www.danizer.es'))
  assert.deepEqual(click('/writing?key=private#private'), { link_type: 'internal', link_destination: '/writing' })
  assert.deepEqual(click('#about'), { link_type: 'section', link_destination: '/#about' })
  assert.deepEqual(click('https://example.org/a?key=private#private'), {
    link_type: 'external', link_destination: 'https://example.org/a',
  })
  for (const url of ['mailto:private@example.org', 'data:image/png;base64,private', 'blob:private']) {
    assert.equal(click(url), undefined)
  }
})

test('Web analytics strips query strings, person updates and referrer paths, including nested Web Vitals', () => {
  const path = 'https://www.danizer.es/writing'
  const url = path + '?q=private#private'
  const event = cleanEvent({
    event: '$web_vitals', $set: { email: 'private' },
    properties: {
      $current_url: url, $session_entry_url: url, $referrer: 'https://example.org/private',
      $set_once: { name: 'private' }, $initial_utm_source: 'private', $gclid: 'private',
      $web_vitals_LCP_event: { navigationURL: url, $current_url: url, value: 190 },
    },
  })
  assert.equal(event.properties.site, 'danizer.es')
  assert.equal(event.properties.$current_url, path)
  assert.equal(event.properties.$referrer, 'https://example.org')
  assert.equal(event.properties.$web_vitals_LCP_event.value, 190)
  assert.doesNotMatch(JSON.stringify(event), /private/)
})

test('Every published article has a unique URL, byline, date and cover', () => {
  assert.equal(slugs.size, posts.length)
  assert.ok(posts.length)
  for (const [position, post] of posts.entries()) {
    assert.match(post.slug, /^[a-z0-9-]+$/)
    assert.ok(post.title && post.description && post.author && post.minutes > 0, post.slug)
    if (originals.includes(post)) assert.equal(new URL(post.source).origin, 'https://www.danizer.es')
    else assert.equal(post.source, 'https://www.leaddevrel.com/p/' + post.slug)
    assert.match(post.date, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(Number.isFinite(Date.parse(post.date)))
    if (position > 0) assert.ok(posts[position - 1].date >= post.date, 'Newest article goes first')
    assert.ok(post.blocks.some(block => block.html?.length))
    for (const image of [post.cover, ...post.blocks.filter(item => item.image).map(item => item.image)]) {
      assert.match(image.src, /^\/images\/(?:writing|passport|receipts)\/[\w-]+\.(?:jpe?g|gif|png|webp|avif)$/i)
      assert.ok(existsSync(new URL('../public' + image.src, import.meta.url)), image.src)
      assert.ok(image.alt && image.width > 0 && image.height > 0, image.src)
    }
  }
})

test('Article bodies contain reviewed tags and direct links only', () => {
  const textTag = /^<\/?(?:p|h[23]|strong|em|ol|ul|li|code|blockquote|hr|br)>$/
  // The map, the journal and municipal records use query parameters to
  // identify individual sources. Keep analytics and sharing tokens out.
  const parameters = new Map([
    ['https://badbillboards.com/', ['city', 'scene', 'spot', 'light', 'place', 'post', 'shot', 'tour', 'view']],
    ['https://journals.plos.org/plosone/article', ['id']],
    ['https://data.cityofnewyork.us/resource/ipu4-2q9a.json', ['$select', '$where']],
    ['https://data.sf.gov/resource/vw6y-z8j6.json', ['service_request_id', '$select']],
  ])
  for (const post of posts) {
    const body = post.blocks.flatMap(block => block.html ?? [block.caption ?? '']).join('')
    for (const [tag] of body.matchAll(/<[^>]*>/g)) {
      if (textTag.test(tag) || tag === '</a>' || /^<ol start="\d+">$/.test(tag)) continue
      const href = tag.match(/^<a href="([^"]+)">$/)?.[1]
      assert.ok(href, 'Check the markup in ' + post.slug)
      if (href.startsWith('/writing/')) {
        assert.ok(slugs.has(href.slice(9)), href)
        continue
      }
      assert.match(href, /^https?:\/\//)
      const url = new URL(href.replaceAll('&amp;', '&'))
      assert.ok(!url.username && !url.password)
      if (url.search) {
        const keys = parameters.get(url.origin + url.pathname)
        assert.ok(originals.includes(post) && keys, href)
        for (const key of url.searchParams.keys()) assert.ok(keys.includes(key), href)
      }
      assert.doesNotMatch(url.hostname, /(^|\.)substack\.com$/)
    }
  }
})

test('The funnel follows the article, with one link per original stage', () => {
  const post = posts.find(item => item.slug === 'developer-funnels-in-developer-relations')
  assert.equal(post.motif, 'funnel')
  assert.equal(post.blocks.filter(block => block.image?.src === '/images/receipts/funnel.avif').length, 1)
  const headings = post.blocks.flatMap(block => block.html ?? [])
    .filter(line => line.startsWith('<h3>'))
    .map(line => line.replace(/<[^>]+>/g, '').trim())
  const stages = content('funnel')
  assert.equal(stages.length, 5)
  assert.deepEqual(stages.map(stage => stage.heading), headings)
  assert.equal(new Set(stages.map(stage => stage.id)).size, stages.length)
  for (const { id, label, example, signal } of stages) {
    assert.match(id, /^[a-z-]+$/)
    assert.ok(label && example && signal, id)
  }
})

test('Work projects can start empty and use only published links and local covers', () => {
  const projects = content('work-projects')
  assert.ok(Array.isArray(projects))
  const titles = new Set()
  for (const { title, description, href, image } of projects) {
    assert.ok(title?.trim() && description?.trim() && !titles.has(title), title)
    titles.add(title)
    if (href !== undefined) {
      assert.match(href, /^(?:https:\/\/|\/[a-zA-Z0-9])/)
      const url = new URL(href, 'https://www.danizer.es')
      assert.ok(url.protocol === 'https:' && !url.username && !url.password, href)
    }
    if (image !== undefined) {
      assert.match(image, /^\/images\/projects\/[\w-]+\.(?:jpe?g|png|webp|avif)$/i)
      assert.ok(existsSync(new URL('../public' + image, import.meta.url)), image)
    }
  }
})

test('Only unique two-letter country codes appear on the public card', () => {
  const countries = content('countries').map(country => country.code)
  assert.ok(countries.length > 0, 'The visa page needs at least one stamp')
  assert.equal(new Set(countries).size, countries.length)
  const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' })
  for (const code of countries) {
    assert.match(code, /^[A-Z]{2}$/)
    assert.ok(names.of(code), code)
  }
})

test('Postmarks have distinct, complete artwork and fixed placements', () => {
  const regions = new Set()
  for (const { code, sheet, crop, shape, x, y, angle, width } of content('countries')) {
    assert.ok(Number.isInteger(sheet) && sheet > 0, code)
    for (const suffix of ['-small', '']) {
      const file = new URL(`../public/images/passport/postmarks-${sheet}${suffix}.avif`, import.meta.url)
      assert.ok(existsSync(file), 'Missing artwork for ' + code)
    }
    const [left, top, w, h] = crop
    assert.ok(left >= 0 && w > 0 && left + w <= 1536, code)
    assert.ok(top >= 0 && h > 0 && top + h <= 1024, code)
    assert.ok(['round', 'square', 'wide'].includes(shape), code)
    assert.equal(w / h, shape === 'wide' ? 1.5 : 1, code)
    const key = [sheet, ...crop].join(',')
    assert.ok(!regions.has(key), 'Repeated artwork for ' + code)
    regions.add(key)
    assert.ok([x, y, angle, width].every(Number.isFinite) && width > 0, code)
  }
})

// Half of the print projected onto an axis. A separating axis proves that
// two prints have space between them even when their corners are rotated.
function extent(mark, axis) {
  const half = mark.width / 2
  if (mark.shape === 'round') return half
  const angle = axis - mark.angle * Math.PI / 180
  const height = mark.shape === 'wide' ? half / 1.45 : half
  return half * Math.abs(Math.cos(angle)) + height * Math.abs(Math.sin(angle))
}

test('The speaker follows actual playback even if the saved preference is on', async t => {
  const session = { type: 'auto' }
  const output = { state: 'suspended', async resume() {}, async close() {}, async decodeAudioData() {} }
  for (const [key, value] of Object.entries({
    document: { hidden: false }, navigator: { maxTouchPoints: 5, audioSession: session },
    AudioContext: function () { return output },
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original)
      else delete globalThis[key]
    })
  }
  t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(1)))
  const states = []
  const unsubscribe = subscribeSoundOutput(() => states.push(soundRunning()))
  t.after(unsubscribe)
  t.after(disableSounds)
  assert.equal(soundPreference('on'), true)
  syncSoundOutput()
  assert.equal(soundRunning(), false)
  assert.equal(session.type, 'auto')
  output.state = 'running'
  output.onstatechange()
  assert.equal(states.at(-1), true)
  assert.equal(session.type, 'playback')
  output.state = 'suspended'
  output.onstatechange()
  assert.equal(states.at(-1), false)
  unsubscribe()
  const count = states.length
  disableSounds()
  assert.equal(states.length, count)
  assert.equal(output.onstatechange, null)
  assert.equal(session.type, 'auto')
})

test('A reload starts the output, skips blocked cues and retries a failed clip on the first tap', async t => {
  const page = { hidden: false }
  let blocked = true
  let clock = 0
  const played = []
  const outputs = []
  class Output {
    state = 'suspended'
    currentTime = 0
    constructor() { outputs.push(this) }
    async resume() {
      if (blocked) return
      await Promise.resolve()
      clock += 1900
      this.state = 'running'
    }
    async close() { this.state = 'closed' }
    async decodeAudioData(bytes) { return new TextDecoder().decode(bytes) }
    createBufferSource() {
      return { playbackRate: {}, connect() {}, start() { played.push(this.buffer) } }
    }
  }
  for (const [key, value] of Object.entries({ document: page, AudioContext: Output, performance: { now: () => clock } })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original)
      else delete globalThis[key]
    })
  }
  let attempts = 0
  const downloads = t.mock.method(globalThis, 'fetch', async path => {
    if (path.endsWith('/foil.mp3') && !attempts++) return new Response(null, { status: 503 })
    return new Response(path)
  })
  t.after(disableSounds)
  const settle = () => new Promise(resolve => setImmediate(resolve))
  syncSoundOutput()
  await settle()
  const count = downloads.mock.callCount()
  assert.equal(outputs[0].state, 'suspended')
  playSound('snow')
  blocked = false
  wakeSounds({ type: 'keydown', isTrusted: true })
  // Only the latest direct action survives a slow first wake.
  playSound('press')
  playSound('foil')
  await settle()
  assert.deepEqual(played, ['/sounds/foil.mp3'])
  assert.equal(downloads.mock.callCount(), count + 1)
  page.hidden = true
  syncSoundOutput()
  assert.equal(outputs[0].state, 'closed')
  page.hidden = false
  syncSoundOutput()
  await settle()
  playSound('snow')
  await settle()
  assert.deepEqual(played, ['/sounds/foil.mp3', '/sounds/snow.mp3'])
  assert.equal(downloads.mock.callCount(), count + 1)
  disableSounds()
  playSound('stamp')
  await settle()
  assert.equal(played.length, 2)
})

test('Mobile sound defaults on, waits for a tap, and releases playback on mute or hide', t => {
  const session = { type: 'auto' }
  const page = { hidden: false }
  const routes = []
  class Output {
    state = 'running'
    constructor() { routes.push(session.type) }
    async close() {}
    async decodeAudioData() {}
  }
  for (const [key, value] of Object.entries({
    document: page, navigator: { maxTouchPoints: 5, audioSession: session }, AudioContext: Output,
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original)
      else delete globalThis[key]
    })
  }
  t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(1)))
  t.after(disableSounds)
  assert.equal(soundPreference(null), true)
  assert.equal(soundPreference('on'), true)
  assert.equal(soundPreference('off'), false)
  const touch = type => wakeSounds({ type, isTrusted: true, isPrimary: true, button: 0, pointerType: 'touch' })
  wakeSounds({ type: 'click', isTrusted: false })
  touch('pointerdown')
  playSound('foil')
  touch('pointercancel')
  touch('pointerdown')
  assert.equal(session.type, 'auto')
  assert.deepEqual(routes, [])
  touch('pointerup')
  wakeSounds({ type: 'click', isTrusted: true })
  assert.deepEqual(routes, ['playback'])
  page.hidden = true
  syncSoundOutput()
  assert.equal(session.type, 'auto')
  enableSounds()
  assert.equal(routes.length, 1)
  page.hidden = false
  enableSounds()
  disableSounds()
  assert.deepEqual(routes, ['playback', 'playback'])
  assert.equal(session.type, 'auto')
  session.type = 'ambient'
  enableSounds()
  disableSounds()
  assert.equal(session.type, 'ambient')
  delete navigator.audioSession
  assert.equal(soundPreference(null), true)
  assert.equal(soundPreference('off'), false)
})

function visitCard({ localStorage, sessionStorage, pathname = '/', roll = 0, shuffle = true } = {}) {
  const dataset = { theme: 'dark' }
  const store = shuffle ? {
    getItem: key => key === cardStorage ? 'shuffle' : localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  } : localStorage
  const window = Object.assign(new EventTarget(), { localStorage: store, sessionStorage })
  const location = { pathname }
  let draws = 0
  const math = Object.create(Math)
  math.random = () => { draws++; return roll }
  runInNewContext(cardScript, { document: { documentElement: { dataset } }, window, location, Math: math })
  return {
    dataset, draws: () => draws,
    enter() {
      location.pathname = '/'
      window.dispatchEvent(new Event(cardVisit))
      return dataset.card
    },
    restore() { window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })) },
  }
}

function savedRound(initial = null) {
  const data = new Map([[roundStorage, initial]])
  return { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) }
}

test('Each ID has an equal chance on first paint and hydration keeps it', () => {
  for (const [draw, expected] of [
    [0, 'ltu'], [.25 - Number.EPSILON, 'ltu'],
    [.25, 'rg'], [.5 - Number.EPSILON, 'rg'],
    [.5, 'cin'], [.75 - Number.EPSILON, 'cin'],
    [.75, 'classic'], [1 - Number.EPSILON, 'classic'],
  ]) {
    const home = visitCard({ roll: draw })
    assert.deepEqual(home.dataset, { theme: 'dark', card: expected })
    assert.equal(home.enter(), expected)
    assert.equal(home.draws(), 1)
  }
  for (const asset of ['paper.svg', 'tide.svg', 'rg.svg', 'rg-seal.svg', 'cin.svg', 'stickers/computer.webp']) {
    assert.ok(existsSync('public/images/passport/' + asset), asset)
  }
})

test('Every four home loads show all four IDs, with no repeats between rounds', () => {
  for (const first of [0, .25, .5, .75]) {
    const localStorage = savedRound()
    let previous
    for (let round = 0; round < 5; round++) {
      const seen = new Set()
      for (const roll of [first, .63, .32, .99]) {
        const id = visitCard({ localStorage, roll }).enter()
        assert.notEqual(id, previous)
        seen.add(id)
        previous = id
      }
      assert.deepEqual(seen, new Set(editions))
    }
  }
})

test('Only visits to the ID count, including client navigation and restored pages', () => {
  const localStorage = savedRound()
  const page = visitCard({ localStorage, pathname: '/writing' })
  page.restore()
  assert.equal(page.draws(), 0)
  assert.equal(page.enter(), 'ltu')
  assert.equal(page.enter(), 'rg')
  page.restore()
  assert.equal(page.dataset.card, 'cin')
  assert.equal(visitCard({ localStorage }).enter(), 'classic')
  assert.notEqual(visitCard({ localStorage, roll: .99 }).enter(), 'classic')
})

test('Damaged or unavailable ID storage never breaks the shuffle', () => {
  for (const raw of ['{', '42', '["fake"]', '["rg","rg"]', '["ltu",null]']) {
    const localStorage = savedRound(raw)
    assert.equal(visitCard({ localStorage }).enter(), 'ltu')
    assert.equal(visitCard({ localStorage }).enter(), 'rg')
  }
  const localStorage = { getItem: () => null, setItem() { throw new Error('Storage full') } }
  const sessionStorage = savedRound()
  assert.equal(visitCard({ localStorage, sessionStorage }).enter(), 'ltu')
  assert.equal(visitCard({ localStorage, sessionStorage }).enter(), 'rg')
  const noStorage = visitCard()
  assert.deepEqual(editions.map(() => noStorage.enter()), editions)
})

test('Snow shortcuts appear on a quarter of refreshes and pick one to three unique links and spots', () => {
  assert.deepEqual(pickSnowLinks(() => .25), [])
  assert.deepEqual(pickSnowLinks(() => .99), [])
  for (const [roll, count] of [[0, 1], [1 / 3, 2], [2 / 3, 3], [.999, 3]]) {
    for (const edge of [0, .999]) {
      const draws = [.25 - Number.EPSILON, roll]
      const links = pickSnowLinks(() => draws.shift() ?? edge)
      assert.equal(links.length, count)
      assert.equal(new Set(links.map(link => link.href)).size, count)
      assert.equal(new Set(links.map(link => link.spot)).size, count)
      for (const { x, y, tilt } of links) {
        assert.ok(Math.abs(x) <= 4 && Math.abs(y) <= 9 && Math.abs(tilt) <= 13)
      }
    }
  }
})

test('Every snow shortcut has an icon and leads to the intended section or profile', () => {
  const found = {}
  for (let i = 0; i < 6; i++) {
    const draws = [0, 0, (i + .5) / 6]
    const [{ label, href, icon }] = pickSnowLinks(() => draws.shift() ?? .5)
    const folder = href.startsWith('https:') ? 'public/images/buttons/' : 'public/buttons/icons/'
    assert.ok(existsSync(folder + icon + '.webp'), label)
    found[label] = href
  }
  assert.deepEqual(found, {
    About: '#about', Building: '#building', Writing: '#writing',
    GitHub: 'https://github.com/danielapassos', X: 'https://x.com/danizeres',
    LinkedIn: 'https://linkedin.com/in/danipassos',
  })
})

test('A pinned front wins before paint and bad or blocked storage uses the configured default', () => {
  const apply = getItem => visitCard({ localStorage: { getItem }, roll: .5, shuffle: false }).dataset.card
  for (const id of editions) {
    assert.equal(apply(key => key === cardStorage ? id : null), id)
  }
  const fallback = defaultCard === 'shuffle' ? 'cin' : defaultCard
  assert.equal(apply(() => null), fallback)
  assert.equal(apply(() => '__proto__'), fallback)
  assert.equal(apply(() => { throw new Error('blocked') }), fallback)
})

test('Each ID sticker has artwork and stays inside the card', () => {
  assert.ok(existsSync('public/sounds/peel.mp3'))
  for (const id of sheet) {
    const { image: [w, h], x, y, width } = designs[id]
    assert.ok(existsSync('public/images/passport/stickers/' + id + '.webp'), id)
    assert.deepEqual(position(id), { id, x, y })
    const start = position(id, -100, -100)
    const end = position(id, 200, 200)
    const height = width * h / w * cardRatio
    assert.ok(start.x >= width / 2 && start.y >= height / 2, id)
    assert.ok(end.x <= 100 - width / 2 && end.y <= 100 - height / 2, id)
  }
})

test('Retiring the skier keeps the rest of the saved ID intact', () => {
  assert.ok(!sheet.includes('skier'))
  const retired = { id: 'skier', x: 86, y: 84.5 }
  const saved = sheet.map((id, i) => position(id, 20 + i * 15, 46))
  assert.deepEqual(restore(JSON.stringify([retired, ...saved])), saved)
  assert.deepEqual(restore(JSON.stringify([retired])), [])
})

test('ID stickers remember a bare card and recover from invalid saved positions', () => {
  assert.deepEqual(initial, [])
  assert.deepEqual(restore(null), [])
  assert.deepEqual(restore(JSON.stringify([position('brasil')])), [position('brasil')])
  const moved = [position('tools', 44, 39), position('computer')]
  assert.deepEqual(restore('[]'), [])
  assert.deepEqual(restore(JSON.stringify(moved)), moved)
  assert.deepEqual(restore('[{"id":"skis","x":120,"y":-1}]'), [position('skis', 120, -1)])
  for (const value of [null, 'broken', '42', '[null]', '[{"id":"x","x":1,"y":2}]',
    '[{"id":"skis","x":null,"y":1}]', JSON.stringify([...moved, ...moved])]) {
    assert.deepEqual(restore(value), initial)
  }
})

test('Every stamp can expand while its neighbours shrink and stay clear', () => {
  const stamps = content('countries')
  const axes = Array.from({ length: 180 }, (_, i) => i * Math.PI / 180)
  for (let active = -1; active < stamps.length; active++) {
    const layout = active < 0 ? stamps : spread(stamps, active)
    const state = stamps[active]?.code ?? 'rest'
    layout.forEach((mark, i) => {
      const label = mark.code + ' during ' + state
      if (i === active) assert.ok(mark.width > 2 * stamps[i].width, label)
      else if (active >= 0) assert.ok(mark.width < stamps[i].width, label)
      assert.ok(extent(mark, 0) < Math.min(mark.x, 518 - mark.x), label)
      assert.ok(extent(mark, Math.PI / 2) < Math.min(mark.y - 37, 305 - mark.y), label)
      for (const other of layout.slice(0, i)) {
        const dx = other.x - mark.x, dy = other.y - mark.y
        const clear = axes.some(axis => {
          const distance = Math.abs(dx * Math.cos(axis) + dy * Math.sin(axis))
          return distance > extent(mark, axis) + extent(other, axis) + 1
        })
        assert.ok(clear, other.code + ' overlaps ' + label)
      }
    })
  }
})

test('The offline GitHub calendar covers a year beginning on Sunday', () => {
  const { start, counts, levels } = content('contributions')
  assert.equal(new Date(start).getUTCDay(), 0)
  assert.equal(counts.length, levels.length)
  assert.ok(counts.length >= 364 && counts.length <= 378)
  assert.ok(counts.every(value => Number.isSafeInteger(value) && value >= 0))
  assert.ok(levels.every(value => Number.isInteger(value) && value >= 0 && value <= 4))
})

test('Shipping receipts mark distinct days and open a working demo', () => {
  const releases = content('receipts')
  const { start, counts } = content('contributions')
  const last = Date.parse(start) + (counts.length - 1) * 86400000
  let previous = Infinity
  for (const { date, commit, title, art, href } of releases) {
    const when = Date.parse(date)
    assert.equal(new Date(when).toISOString().slice(0, 10), date)
    assert.ok(when < previous, 'Keep receipts newest first with at most one per day')
    assert.ok(when <= last, 'Refresh the backup calendar to include ' + date)
    previous = when
    assert.match(commit, /^[0-9a-f]{7}$/)
    assert.ok(title.trim() && title.length <= 17, title + ' must fit the receipt')
    assert.match(art, /^[a-z0-9-]+$/)
    assert.ok(existsSync(new URL('../public/images/receipts/' + art + '.avif', import.meta.url)), art)
    if (href.startsWith('/writing/')) {
      const [slug, anchor] = href.slice(9).split('#')
      const article = posts.find(post => post.slug === slug)
      assert.ok(article, href)
      if (anchor) assert.equal(anchor, article.motif, href)
    } else {
      assert.ok(['#visas', '#snow'].includes(href), href)
    }
  }
})

test('The receipt uses San Francisco time and encodes its date, count and total', () => {
  const picks = [{ minutes: 4 }, { minutes: 4 }, { minutes: 6 }]
  const evening = ticket(picks, new Date('2026-12-29T07:05:00Z'))
  assert.equal(evening.stamp, '28 DEC 2026   11:05PM')
  assert.equal(evening.order, '2305')
  assert.equal(evening.total, 14)
  assert.equal(evening.serial, 'DB-261228-0314')
  assert.match(evening.bars, /^[01]{167}$/)
  const midnight = ticket(picks.slice(1), new Date('2026-07-03T07:00:00Z'))
  assert.equal(midnight.stamp, '03 JUL 2026   12:00AM')
  assert.equal(midnight.order, '0000')
  assert.equal(midnight.serial, 'DB-260703-0210')
  assert.notEqual(evening.bars, midnight.bars)
})

test('The receipt feeds progressively and finishes before the slot reaches the top', () => {
  for (const [width, viewport] of [[216, 320], [254, 844], [276, 1060]]) {
    const height = width * sheetRatio
    let previous = visibleFeed(viewport + 100, height, viewport)
    assert.equal(previous, stub)
    for (let top = viewport; top >= 10; top--) {
      const feed = visibleFeed(top, height, viewport)
      assert.ok(feed >= previous && feed <= 1)
      assert.ok((feed - previous) * height < 1.1, 'One pixel of scroll should advance the paper smoothly')
      previous = feed
    }
    assert.equal(previous, 1)
  }
})

test('A receipt stays pinned and keeps its length as it feeds, twists and retracts', () => {
  const mesh = triangles()
  assert.equal(mesh.length, 6 * rows * columns)
  assert.ok(mesh.every(index => index < points))
  const v = new Float32Array(points * stride)
  const band = (columns + 1) * stride
  const near = (x, y) => assert.ok(Math.abs(x - y) < .00001, x + ' should be near ' + y)
  for (const feed of [stub, .12, .25, .45, .7, 1]) {
    for (const [sway, lift, twist, flutter] of [[0, 0, 0, 0], [.38, 1.1, 1.2, .9], [-.36, 1, -1, -.6], [.13, -.55, .34, -.93]]) {
      bend(v, { feed, sway, lift, twist, flutter })
      assert.ok(v.every(Number.isFinite))
      for (let i = 0; i < band; i += stride) {
        near(v[i], i / stride / columns - .5)
        near(v[i + 1], 0)
        near(v[i + 2], 0)
        near(v[i + 4], 1 - feed)
        near(v[i + band * rows + 4], 1)
      }
      for (let i = band; i < v.length; i += stride) {
        assert.ok(v[i + 1] > v[i + 1 - band], 'A strip folded behind the preceding row')
        assert.ok(v[i + 4] > v[i + 4 - band], 'Ink should advance with the sheet')
      }
      let length = 0
      for (let row = 1; row <= rows; row++) {
        const i = row * band + columns / 2 * stride
        length += Math.hypot(...[0, 1, 2].map(axis => v[i + axis] - v[i + axis - band]))
      }
      near(length, feed * sheetRatio)
    }
  }
})
