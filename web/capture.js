import { V, ry, Q } from '../body/math.js'
import { studio } from './studio.js'
import { clips } from '../motion/index.js'
import { place, pair, slots } from './layout.js'
window.sheet = (sets, width) => {
  const canvas = document.createElement('canvas')
  const view = studio(canvas, true)
  view.resize(width * 2, Math.round((width * 9) / 8))
  const out = document.createElement('canvas'),
    h = Math.round((width * 9) / 16)
  out.width = width
  out.height = h * sets.length
  const ctx = out.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.font = '500 ' + width * 0.021 + 'px "Helvetica Neue",Arial,sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#e0ecf2'
  ctx.letterSpacing = -width * 0.00022 + 'px'
  for (let [row, set] of sets.entries()) {
    if (set.film !== undefined) {
      const { actors, labels, height } = reel.film(set.film)
      view.draw(actors, height)
      ctx.globalAlpha = 1
      ctx.drawImage(canvas, 0, h * row, width, h)
      for (const { id, slot, alpha } of labels) {
        ctx.globalAlpha = alpha
        ctx.fillText(clips[id].label, slot * width, h * (row + 0.934))
      }
      ctx.globalAlpha = 1
      continue
    }
    const { ids, frame, yaw = 0 } = set
    let height = set.height ?? 2.62
    let people = ids.length === 2 ? pair(ids, frame, yaw) : place(ids, frame ?? 1, yaw, height)
    if (frame === undefined) people.forEach((u, i) => (u.pose = clips[ids[i]].sample(clips[ids[i]].hit)))
    if (set.target)
      for (let u of people) {
        const p = u.pose.p[set.target].clone().applyQuaternion(ry(u.yaw))
        u.z -= p.z
        u.x = -p.x
        u.pose.transform(Q(), V(0, 1.25 - p.y - (set.rise ?? 0), 0))
      }
    if (set.plain) for (let u of people) u.plain = true
    view.draw(people, height, set.target ? 1.25 : undefined)
    ctx.drawImage(canvas, 0, h * row, width, h)
    const labels = ids.length === 2 ? [ids[0]] : ids
    for (let [i, id] of labels.entries())
      ctx.fillText(clips[id].label, (ids.length === 3 ? slots[i] : 0.5) * width, h * (row + 0.923))
  }
  return out.toDataURL('image/jpeg', 0.965).split(',')[1]
}

import { encore, original } from './film.js'
let reel = encore
let image, output, draw, ctx
window.stage = (width, height, high, first = false) => {
  reel = first ? original : encore
  image = document.createElement('canvas')
  draw = studio(image, high)
  draw.resize(width, height)
  output = document.createElement('canvas')
  output.width = width
  output.height = height
  ctx = output.getContext('2d', { alpha: false })
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = '500 ' + width * 0.021 + 'px "Helvetica Neue",Arial,sans-serif'
  ctx.fillStyle = '#f1f8fa'
  ctx.letterSpacing = -width * 0.00029 + 'px'
}
window.exposure = (t, samples, title, plain = false) => {
  const frame = Math.round(t * 60)
  const { width, height } = output
  const { film, sections } = reel
  const batch = film(frame)
  const cut = sections.some((s) => s.start === frame)
  for (let k = 0; k < samples; k++) {
    const dt = ((k + 0.5) / samples - 0.5) * 0.44
    const { actors } = Math.abs(dt) < 0.00001 ? batch : film(Math.max(cut ? frame : 0, frame + dt))
    if (plain) for (const actor of actors) actor.plain = true
    draw.draw(actors, batch.height)
    if (draw.renderer.getContext().isContextLost()) throw Error('Graphics context lost')
    ctx.globalAlpha = 1 / (k + 1)
    ctx.drawImage(image, 0, 0)
  }
  if (title)
    for (const { id, slot, alpha } of batch.labels) {
      ctx.globalAlpha = alpha
      ctx.fillText(clips[id].label, width * slot, height * 0.934)
    }
  return output.toDataURL('image/jpeg', 0.986).split(',')[1]
}
