// Plain scripts keep the downloaded kit usable without a server.
const byId = id => document.getElementById(id)
const grid = byId('grid')
const groups = byId('groups')
const preview = byId('preview')
const download = byId('download')
const snippet = byId('snippet')
const copy = byId('copy')
const tabs = Object.keys(catalog)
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
  preview.className = item.className
  preview.setAttribute('aria-label', 'Try ' + label)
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

function filter(group, key) {
  for (const button of groups.children) {
    button.setAttribute('aria-pressed', button.textContent === group)
  }
  const items = catalog[current]
  const entries = group === 'All' ? Object.values(items) : [items[group]]
  const list = document.createDocumentFragment()
  for (const section of entries) {
    for (const [id, label] of Object.entries(section)) {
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
  select(entries.some(section => Object.hasOwn(section, key)) ? key : grid.firstElementChild.dataset.key)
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
  groups.replaceChildren()
  for (const group of ['All', ...Object.keys(catalog[current])]) {
    const button = document.createElement('button')
    button.textContent = group
    button.addEventListener('click', () => filter(group))
    groups.append(button)
  }
  filter('All', key)
}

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
