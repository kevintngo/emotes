import { ry } from '../body/math.js'
import { studio } from './studio.js'
import { clips, emotes } from '../motion/index.js'
import { pair, place } from './layout.js'
const canvas = document.createElement('canvas')
const engine = studio(canvas, true)
const heights = {
  MatchPoint: 2.62,
  HeavyLifting: 2.47,
  FullSend: 2.58,
  PerfectTen: 2.52,
  JumpScare: 2.42,
  FrontRow: 2.66,
  Rimshot: 2.51,
  StringTheory: 2.56,
  NearMiss: 2.24,
  HighFlyers: 2.4,
  PhotoOp: 2.4,
}
window.renderArt = () => {
  const col = 396,
    h = 300,
    rows = Math.ceil(emotes.length / 5)
  const atlas = document.createElement('canvas')
  atlas.width = col * 5
  atlas.height = h * rows
  const board = document.createElement('canvas')
  board.width = atlas.width
  board.height = (h + 48) * rows
  const px = atlas.getContext('2d'),
    sheet = board.getContext('2d')
  px.imageSmoothingQuality = 'high'
  sheet.imageSmoothingQuality = 'high'
  sheet.fillStyle = '#071018'
  sheet.fillRect(0, 0, board.width, board.height)
  sheet.fillStyle = '#f5f6f7'
  sheet.font = '500 26px "Helvetica Neue",Arial,sans-serif'
  sheet.letterSpacing = '-0.63px'
  sheet.textAlign = 'center'
  engine.resize(2 * col, 2 * h)
  for (const [k, item] of emotes.entries()) {
    const f = item.hit,
      ids = item.takes.map((c) => clips.indexOf(c))
    const zoom = heights[item.id] ?? (ids.length === 2 ? 2.51 : 2.223)
    const actors = ids.length === 2 ? pair(ids, f) : place(ids, f)
    engine.draw(actors, zoom)
    const x = (k % 5) * col,
      row = Math.floor(k / 5),
      y = row * (h + 48)
    px.drawImage(canvas, x, row * h, col, h)
    sheet.drawImage(canvas, x, y, col, h)
    sheet.fillText(item.label, x + 0.5 * col, y + h + 22)
  }
  return [atlas.toDataURL('image/jpeg', 0.925), board.toDataURL('image/jpeg', 0.944), details()].map(
    (r) => r.split(',')[1],
  )
}

function details() {
  const w = 528,
    h = 402
  const shots = [
    [clips.findIndex((c) => c.id === 'QuickDrawA'), 57, -0.79, 'head', 0.103, 0.415],
    [0, 8, 0.56, 'head', 0.082, 0.336],
    [2, 60, -0.1, 'spine_03', 0.104, 0.287],
    [11, 84, -0.87, 'head', 0.077, 0.39],
    [clips.findIndex((c) => c.id === 'LeftHangingB'), 63, 0.54, 'head', 0.07, 0.333],
    [6, 84, -0.59, 'spine_01', 0.045, 0.325],
    [3, 53, 0.28, 'head', 0.134, 0.458],
    [clips.findIndex((c) => c.id === 'QuickDrawB'), 62, -0.61, 'head', 0.101, 0.431],
    [21, 90, -0.31, 'head', 0.1, 0.451],
    [28, 92, 0.07, 'hand_r', 0.153, 0.457],
    [25, 129, -0.16, 'spine_03', -0.173, 0.603],
    [27, 89, 0.39, 'head', 0.096, 0.395],
    [20, 83, -0.1, 'hand_r', 0.153, 0.543],
    [30, 30, 0.72, 'head', 0.127, 0.469],
    [22, 116, -0.11, 'head', 0.015, 0.663],
    [26, 81, 0.12, 'hand_r', 0.161, 0.542],
  ]
  const images = document.createElement('canvas')
  images.width = w * 4
  images.height = h * Math.ceil(shots.length / 4)
  const context = images.getContext('2d')
  context.imageSmoothingQuality = 'high'
  engine.resize(w * 2, h * 2)
  for (const [i, [id, frame, yaw, bone, rise, span]] of shots.entries()) {
    const actor = place([id], frame, yaw)[0]
    const p = actor.pose.p[bone].clone().applyQuaternion(ry(actor.yaw))
    actor.z = -p.z
    actor.x = -p.x
    engine.draw([actor], span, p.y + rise)
    context.drawImage(canvas, (i % 4) * w, Math.floor(i / 4) * h, w, h)
  }
  return images.toDataURL('image/jpeg', 0.967)
}
