import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { editions, homeScript, modeForBuild } from '../src/components/editions/selection.ts'

const key = 'portfolio.editions.v1'

function browser() {
  const store = () => {
    const map = new Map()
    return { getItem: id => map.get(id) ?? null, setItem: (id, value) => map.set(id, value) }
  }
  const localStorage = store()
  const sessionStorage = store()
  const history = { state: { existing: 1 }, replaceState(state) { this.state = state } }
  function visit({ mode = 'rotate', hash = '', path = '/', block = 0, type = 'navigate', roll = .7 } = {}) {
    const dataset = {}
    const images = []
    const window = {}
    if (block < 1) window.localStorage = localStorage
    if (block < 2) window.sessionStorage = sessionStorage
    const env = {
      window, document: { documentElement: { dataset } },
      location: { pathname: path, hash, search: '?edition=terminal' },
      performance: { getEntriesByType: () => [{ type }] },
      sessionStorage: window.sessionStorage, history,
      Math: { floor: Math.floor, random: () => roll },
      Image: class { set src(url) { images.push(url) } },
      matchMedia: () => ({ matches: false }),
    }
    runInNewContext(homeScript(mode), env)
    const first = dataset.edition
    const round = localStorage.getItem(key)
    runInNewContext(homeScript(mode), env)
    assert.equal(dataset.edition, first, 'hydration must reuse the same draw')
    assert.equal(localStorage.getItem(key), round)
    assert.deepEqual(images, first === 'terminal' ? Array(2).fill('/images/editions/terminal.webp') : [])
    return first
  }
  return { visit, history }
}

test('first draw is random, reload always changes the skin, including with storage denied', () => {
  assert.deepEqual(editions, ['original', 'terminal'])
  assert.equal(browser().visit({ roll: .4999 }), 'original')
  for (const block of [0, 1, 2]) {
    const { visit, history } = browser()
    for (let i = 0; i < 6; i++) {
      assert.equal(visit({ block }), 'terminal')
      assert.equal(visit({ block, type: 'reload' }), 'original')
    }
    assert.equal(history.state.existing, 1)
  }
})

test('history, articles, direct section links and a fixed build preserve the round', () => {
  const { visit } = browser()
  assert.equal(modeForBuild(), 'rotate')
  assert.throws(() => modeForBuild('invalid'))
  assert.equal(visit(), 'terminal')
  assert.equal(visit({ path: '/writing/my-website' }), undefined)
  for (const hash of ['#id', '#work', '#visas', '#stickers', '#writing', '#building', '#snow']) {
    assert.equal(visit({ hash }), 'original')
  }
  assert.equal(visit({ type: 'back_forward' }), 'terminal')
  assert.equal(visit({ mode: 'terminal' }), 'terminal')
  assert.equal(visit({ mode: 'original' }), 'original')
  assert.equal(visit(), 'original')
})
