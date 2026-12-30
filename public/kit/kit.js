// Plain scripts keep the downloaded kit usable without a server.
const byId = id => document.getElementById(id)
const grid = byId('grid')
const groups = byId('groups')
const preview = byId('preview')
const download = byId('download')
const snippet = byId('snippet')
const copy = byId('copy')
const tabs = ['buttons', 'stamps']
// Browsers can block the download attribute between local file URLs.
// In an extracted kit the files are already on disk, so open the original.
const offline = location.protocol === 'file:'
if (offline) {
  for (const link of [download, byId('motion')]) {
    link.removeAttribute('download')
    link.target = '_blank'
    link.rel = 'noopener'
  }
  download.textContent = 'Open WebP'
  download.title = 'Open the original file in a new tab'
  byId('motion').textContent = 'View CSS'
}
let current
let copyTimer

function select(key) {
  const item = grid.querySelector('[data-key="' + key + '"]')
  if (!item) return
  for (const button of grid.children) button.setAttribute('aria-pressed', button === item)
  const label = item.getAttribute('aria-label')
  const button = current === 'buttons'
  const size = button ? 384 : 480
  const filename = key + '.webp'
  byId('name').textContent = label
  byId('meta').textContent = size + ' × ' + size + ' · Transparent WebP'
  preview.firstElementChild.src = item.firstElementChild.src
  const detail = zoom.querySelector('img')
  detail.src = item.firstElementChild.src
  detail.alt = label
  preview.className = item.className
  preview.setAttribute('aria-label', 'Enlarge ' + label)
  byId('motion').hidden = !button
  download.href = item.firstElementChild.src
  if (!offline) download.download = filename
  snippet.value = button
    ? '<button type="button" class="button-3d" aria-label="' + label + '">\n' +
      '  <img src="./' + filename + '" width="64" height="64" alt="">\n</button>'
    : '<img src="./' + filename + '" width="112" height="112" alt="' + label + ' stamp">'
  snippet.hidden = true
  copy.textContent = 'Copy HTML'
  byId('status').textContent = ''
  if (location.hash !== '#' + current + '/' + key) {
    history.replaceState(null, '', '#' + current + '/' + key)
  }
}

// Search ignores case, spacing and accent marks (for example, "cafe trieste").
const normalize = text => text.normalize('NFD').replace(/['’]/g, '').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim()
const search = byId('search')
const albums = byId('albums')
const empty = byId('empty')
let album, group

function choices(target, names, value, onSelect) {
  target.hidden = names.length === 0
  target.replaceChildren()
  if (target.hidden) return
  for (const name of ['All', ...names]) {
    const button = document.createElement('button')
    button.textContent = name
    button.setAttribute('aria-pressed', name === value)
    button.addEventListener('click', () => {
      for (const other of target.children) other.setAttribute('aria-pressed', other === button)
      search.value = ''
      onSelect(name)
    })
    target.append(button)
  }
}

function filter(key) {
  const terms = normalize(search.value).split(' ')
  const list = document.createDocumentFragment()
  const subsets = album === 'All' ? Object.keys(catalog[current]) : catalog.albums[album]
  for (const set of group === 'All' ? subsets : [group]) {
    for (const [id, label] of Object.entries(catalog[current][set])) {
      const keywords = normalize([id, label, set].join(' '))
      if (!terms.every(term => keywords.includes(term))) continue
      const button = document.createElement('button')
      button.className = current === 'buttons' ? 'button-3d' : 'disc'
      button.dataset.key = id
      button.title = label
      button.setAttribute('aria-label', label)
      const image = new Image()
      image.alt = ''
      image.loading = 'lazy'
      image.src = (current === 'buttons' ? '../buttons/icons/' : '../stamps/') + id + '.webp'
      button.append(image)
      button.addEventListener('click', () => select(id))
      list.append(button)
    }
  }
  grid.replaceChildren(list)
  const hasResults = grid.childElementCount > 0
  empty.hidden = hasResults
  preview.closest('aside').hidden = !hasResults
  if (!hasResults) return
  const match = Array.from(grid.children).find(item => item.dataset.key === key)
  select((match || grid.firstElementChild).dataset.key)
}

function showAlbum(name, key) {
  album = name
  group = 'All'
  const sets = current === 'buttons' ? Object.keys(catalog.buttons) : catalog.albums[album] || []
  choices(groups, sets, group, value => {
    group = value
    filter()
  })
  filter(key)
}

function openCollection() {
  const [name, key] = location.hash.slice(1).split('/')
  current = tabs.includes(name) ? name : 'buttons'
  for (const id of tabs) {
    const tab = byId(id)
    const entries = Object.values(catalog[id])
    tab.firstElementChild.textContent = entries.reduce((sum, row) => sum + Object.keys(row).length, 0)
    if (id === current) tab.setAttribute('aria-current', 'page')
    else tab.removeAttribute('aria-current')
  }
  grid.dataset.tab = current
  search.value = ''
  const names = current === 'stamps' ? Object.keys(catalog.albums) : []
  const selected = names.find(name => catalog.albums[name].some(set => Object.hasOwn(catalog.stamps[set], key))) || 'All'
  choices(albums, names, selected, showAlbum)
  showAlbum(selected, key)
}

search.addEventListener('input', () => filter())

const zoom = byId('zoom')
preview.addEventListener('click', () => {
  zoom.classList.toggle('dark', byId('stage').classList.contains('dark'))
  zoom.showModal()
})
zoom.addEventListener('click', () => zoom.close())


byId('light').addEventListener('click', event => {
  const dark = byId('stage').classList.toggle('dark')
  event.currentTarget.setAttribute('aria-pressed', dark)
})
copy.addEventListener('click', async () => {
  const text = snippet.value
  try {
    await navigator.clipboard.writeText(text)
    if (text !== snippet.value) return
    copy.textContent = 'Copied'
    byId('status').textContent = 'HTML copied'
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { copy.textContent = 'Copy HTML' }, 1900)
  } catch {
    if (text !== snippet.value) return
    snippet.hidden = false
    snippet.focus()
    snippet.select()
    byId('status').textContent = 'Select and copy the HTML below'
  }
})
window.addEventListener('hashchange', openCollection)
openCollection()
