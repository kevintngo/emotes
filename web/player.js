import { studio } from './studio.js'
import { clips, groups, emotes } from '../motion/index.js'
import { pair, place, slots } from './layout.js'
import { encodeClips } from '../body/glb.js'

const el = (id) => document.getElementById(id)
const icons = {
  props:
    'M5.1 13.2 7 6.4q.6-2.2 2.7-1.4l2.3.9 2.3-.9q2.1-.8 2.7 1.4l1.9 6.8 M5.9 10.6q6.1 1.8 12.2 0 M1.5 12.7q10.5 3.2 21 0c-.8 4.2-4.9 6.4-10.5 6.4S2.3 16.9 1.5 12.7Z',
  browse: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  save: 'M12 3v12m-5-5 5 5 5-5 M4 15v5h16v-5',
  full: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink: 'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
  play: 'M7 4l13 8-13 8Z',
  pause: 'M6 5h3.3v14H6zM14.7 5H18v14h-3.3z',
  prev: 'M5 5v14h1.6V5zM19 5 8.3 12 19 19z',
  next: 'M17.5 5v14h1.6V5zM5 5l10.7 7L5 19z',
  repeat: 'M5 10V9a4 4 0 0 1 4-4h10m-3-3 3 3-3 3 M19 14v1a4 4 0 0 1-4 4H5m3-3-3 3 3 3',
  reset: 'M3 11a9 9 0 1 1 2.8 7.4M3 5v6h6',
  close: 'M6 6l12 12M18 6 6 18',
  mode: 'M4 8v8m8-11v14m8-11v8',
  single: 'M8 4H4v4M16 4h4v4M4 16v4h4m8 0h4v-4 M12 8v8',
  hide: 'M3 3l18 18M9 5.7A11 11 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.7 4.5 M6.1 7.2A18 18 0 0 0 2 12s3.6 7 10 7q2.8 0 4.9-1.2 M9 10a3.6 3.6 0 0 0 5 5',
  show: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
}
const icon = (target, key = target) => {
  const node = el(target)
  node.querySelector('svg')?.remove()
  const filled = ['prev', 'next', 'pause', 'play'].includes(key)
  node.insertAdjacentHTML(
    'afterbegin',
    '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="' +
      (filled ? 0.82 : 1.76) +
      '" stroke-linejoin="round" stroke-linecap="round" fill="' +
      (filled ? 'currentColor' : 'none') +
      '"><path d="' +
      icons[key] +
      '"/></svg>',
  )
}
for (let id of [
  'browse',
  'full',
  'props',
  'save',
  'prev',
  'next',
  'repeat',
  'mode',
  'reset',
  'close',
  'hide',
  'show',
])
  icon(id)
const canvas = el('view')
const picker = el('picker')
const seek = el('seek')
const labels = el('labels')
document.documentElement.style.setProperty('--atlas', Math.ceil(emotes.length / 5) * 100 + '%')
const compact = () => window.innerWidth / window.innerHeight < 1.12
const first = emotes.map((e) => clips.indexOf(e.takes[0]))
const row = (n) => groups.findIndex((g) => g.includes(first[n]))
const entry = (n) => emotes.findIndex((e) => e.takes.includes(clips[n]))
const wrap = (x, n) => (x + n) % n
const digits = (x) => String(x).padStart(2, '0')
const rates = [1, 0.75, 0.5, 0.25, 1.25, 1.5]
let index = 0,
  props = true,
  lineup = !compact(),
  list,
  poseAt,
  max,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
let scene,
  angle = 0,
  rate = 0,
  repeat = false,
  t = 0,
  time = performance.now(),
  height = 2.62,
  aspect = 16 / 9,
  dirty = true
let clean = false,
  toast,
  grip,
  active = false,
  auto = false
function message(text) {
  clearTimeout(toast)
  el('status').textContent = text
  el('status').classList.add('visible')
  toast = setTimeout(() => el('status').classList.remove('visible'), 1700)
}
function play(state) {
  playing = state
  el('toggle').setAttribute('aria-label', state ? 'Pause' : 'Play')
  icon('toggle', state ? 'pause' : 'play')
  time = performance.now()
  dirty = true
}
function resize() {
  const root = el('stage')
  const w = root.clientWidth,
    h = root.clientHeight
  const ideal = list.length === 3 ? 4.53 : list.length === 2 ? 3.19 : 1.93
  aspect = w / h
  height = Math.max(2.62, ideal / aspect)
  const px = Math.min(2, devicePixelRatio, Math.sqrt(2500000 / (w * h)))
  scene.resize(Math.max(1, Math.round(w * px)), Math.max(1, Math.round(h * px)))
  dirty = true
}
function select(n, group = lineup, restart = true) {
  index = n
  lineup = group
  list = group ? groups[row(n)] : emotes[n].takes.map((c) => clips.indexOf(c))
  const multi = list.length === 3,
    paired = list.length === 2
  el('stage').dataset.layout = multi ? 'lineup' : paired ? 'pair' : 'single'
  const numbers = multi
    ? [digits(entry(list[0]) + 1), digits(entry(list[2]) + 1)].join('–')
    : digits(index + 1)
  el('position').textContent = numbers + ' / ' + digits(emotes.length)
  el('mode').setAttribute('aria-pressed', String(lineup))
  el('mode').setAttribute('aria-label', lineup ? 'Switch to single emotes' : 'Switch to lineups')
  el('mode').querySelector('span').textContent = lineup ? 'Lineup' : 'Single'
  icon('mode', lineup ? 'mode' : 'single')
  max = Math.max(...list.map((k) => clips[k].frames))
  seek.max = max
  poseAt = paired ? (f) => pair(list, f, angle) : (f) => place(list, f, angle, height, aspect)
  document.title = multi ? 'Emotes' : emotes[index].label + ' · Emotes'
  labels.replaceChildren()
  for (let [i, k] of (paired ? [list[0]] : list).entries()) {
    const tag = document.createElement(multi ? 'button' : 'span')
    tag.textContent = clips[k].label
    tag.title = multi ? 'View ' + clips[k].label : clips[k].cue
    tag.style.left = 100 * (multi ? slots[i] : 0.5) + '%'
    if (multi) tag.onclick = () => select(entry(k), false)
    labels.append(tag)
  }
  const name = multi ? 'lineup' : emotes[index].label
  el('save').title =
    'Save ' +
    name +
    ' as a GLB with the plain dummy and ' +
    list.length +
    (list.length === 1 ? ' clip' : ' clips')
  for (let [j, c] of [...el('cards').children].entries())
    c.setAttribute('aria-current', String(list.includes(first[j])))
  resize()
  t = 0
  if (restart) play(true)
  else {
    play(playing)
    if (!playing) t = clips[list[0]].hit
  }
}
function next(step = 1) {
  const nextIndex = lineup
    ? entry(groups[wrap(row(index) + step, groups.length)][0])
    : wrap(index + step, emotes.length)
  select(nextIndex)
}
function frame() {
  const f = Math.min(max, Math.round(t))
  const people = poseAt(Math.min(t, max))
  if (!props) for (const actor of people) actor.plain = true
  scene.draw(people, height)
  seek.value = f
  seek.style.setProperty('--at', (f / max) * 100 + '%')
  const time = (f / 60).toFixed(2) + ' / ' + (max / 60).toFixed(2) + ' s'
  if (el('timer').textContent !== time) {
    el('timer').textContent = time
    seek.setAttribute('aria-valuetext', 'Frame ' + f + ' of ' + max)
  }
  dirty = false
}
function animate(now) {
  const dt = Math.max(0, Math.min(90, now - time))
  time = now
  if (!picker.open && !document.hidden && active) {
    if (playing) {
      t += dt * 0.06 * rates[rate]
      if (t >= max + (repeat ? 0 : 12)) {
        const over = t - max - (repeat ? 0 : 12)
        if (!repeat) next(1)
        t = over
      }
      dirty = true
    }
    if (dirty) frame()
  }
  requestAnimationFrame(animate)
}
function jump(k) {
  play(false)
  t = Math.min(max, Math.max(0, k))
  seek.value = t
  dirty = true
}
function rotate(a) {
  angle = a
  el('reset').hidden = Math.abs(angle) < 0.0001
  dirty = true
}
function toggleUi() {
  clean = !clean
  document.body.classList.toggle('clean', clean)
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    message('Full screen is unavailable in this window')
  }
}
function save() {
  const ids = [...list],
    slug = ids.length === 3 ? 'Emotes-' + (row(index) + 1) : emotes[index].id
  try {
    const data = encodeClips(
      'Dummy',
      null,
      ids.map((i) => clips[i]),
    )
    const url = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }))
    const a = document.createElement('a')
    a.href = url
    a.download = slug + '.glb'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    message(slug + '.glb')
  } catch (e) {
    console.error(e)
    message('Could not create the GLB')
  }
}
function browse() {
  if (picker.open) {
    picker.close()
    return
  }
  picker.showModal()
  const current = el('cards').querySelector('[aria-current=true]')
  current?.focus()
}
for (let [k, e] of emotes.entries()) {
  const card = document.createElement('button')
  card.type = 'button'
  card.className = 'card'
  card.title = e.takes.map((c) => c.cue).join(' ')
  card.setAttribute('aria-label', e.label + (e.spacing ? ' · Pair' : ''))
  const art = document.createElement('i')
  art.style.setProperty('--x', (k % 5) * 25 + '%')
  art.style.setProperty(
    '--y',
    (Math.floor(k / 5) * 100) / Math.max(1, Math.ceil(emotes.length / 5) - 1) + '%',
  )
  const name = document.createElement('span')
  name.textContent = e.label
  card.append(art, name)
  if (e.spacing) {
    const badge = document.createElement('b')
    badge.textContent = 'Pair'
    card.append(badge)
  }
  card.onclick = () => {
    picker.close()
    select(k, false)
  }
  el('cards').append(card)
}
el('prev').onclick = () => next(-1)
el('next').onclick = () => next(1)
el('toggle').onclick = () => play(!playing)
el('reset').onclick = () => rotate(0)
el('mode').onclick = () => select(index, !lineup)
el('repeat').onclick = () => {
  repeat = !repeat
  el('repeat').setAttribute('aria-pressed', String(repeat))
  message(repeat ? 'Repeating selection' : 'Playing all emotes')
}
el('speed').onclick = () => {
  rate = (rate + 1) % rates.length
  el('speed').textContent = rates[rate] + '×'
}
el('browse').onclick = browse
el('full').onclick = fullscreen
el('hide').onclick = toggleUi
el('show').onclick = toggleUi
el('props').onclick = () => {
  props = !props
  el('props').setAttribute('aria-pressed', String(props))
  message(props ? 'Props on' : 'Props off')
  dirty = true
}
el('save').onclick = save
el('close').onclick = () => picker.close()
picker.onclick = (e) => {
  if (e.target === picker && !picker.matches(':hover')) picker.close()
}
picker.onclose = () => {
  time = performance.now()
  dirty = true
}
seek.onpointerdown = () => {
  auto = playing
  play(false)
}
seek.oninput = () => jump(Number(seek.value))
seek.onchange = () => {
  if (auto) play(true)
  auto = false
}
seek.onpointercancel = () => {
  if (auto) play(true)
  auto = false
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary) return
  canvas.setPointerCapture(e.pointerId)
  grip = { x: e.clientX, y: e.clientY, angle }
}
canvas.onpointermove = (e) => {
  if (!grip || !e.isPrimary) return
  const dx = e.clientX - grip.x
  if (Math.abs(dx) > 4 || grip.spin) {
    grip.spin = true
    rotate(grip.angle - (dx * 5.2) / Math.min(innerWidth, 1100))
  }
}
canvas.onpointerup = (e) => {
  if (!grip || !e.isPrimary) return
  if (!grip.spin && Math.abs(grip.y - e.clientY) < 12) {
    if (clean) toggleUi()
    else if (list.length === 3) {
      const i = Math.min(2, Math.floor((3 * e.clientX) / innerWidth))
      select(entry(list[i]), false)
    } else play(!playing)
  }
  grip = null
}
canvas.onpointercancel = () => (grip = null)
canvas.ondblclick = () => rotate(0)
document.onkeydown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const k = e.key.toLowerCase()
  if (picker.open) {
    if (k === 'b') browse()
    return
  }
  if (e.target === seek && ['arrowleft', 'arrowright', 'home', 'end'].includes(k)) return
  if (k === ' ' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
  const keys = {
    ' ': () => play(!playing),
    arrowleft: () => next(-1),
    arrowright: () => next(),
    ',': () => jump(Math.round(t) - 1),
    '.': () => jump(Math.round(t) + 1),
    home: () => jump(0),
    end: () => jump(max),
    r: () => rotate(0),
    f: fullscreen,
    l: () => el('repeat').click(),
    b: browse,
    h: toggleUi,
    p: () => el('props').click(),
    v: () => select(index, !lineup),
  }
  if (list.length === 3 && ['1', '2', '3'].includes(k)) return select(entry(list[Number(k) - 1]), false)
  if (keys[k]) {
    e.preventDefault()
    keys[k]()
  }
}
document.onfullscreenchange = () => {
  icon('full', document.fullscreenElement ? 'shrink' : 'full')
  resize()
}
if (!document.fullscreenEnabled) el('full').hidden = true
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  active = false
  message('Restoring graphics…')
})
canvas.addEventListener('webglcontextrestored', () => location.reload())
try {
  scene = studio(canvas)
  const fromLink = () => {
    const name = (location.hash.slice(1) || document.body.dataset.start || '').toLowerCase()
    const reel = name === 'encore'
    const n = emotes.findIndex((e) => e.id.toLowerCase() === (reel ? 'fullsend' : name))
    select(Math.max(n, 0), (reel || n < 0) && !compact(), false)
  }
  window.addEventListener('hashchange', fromLink)
  fromLink()
  active = true
  new ResizeObserver(resize).observe(el('stage'))
  frame()
  time = performance.now()
  requestAnimationFrame(animate)
} catch (e) {
  el('error').hidden = false
  el('error').textContent = 'The 3D player needs WebGL 2. Try a browser with hardware acceleration enabled.'
  console.error(e)
}
