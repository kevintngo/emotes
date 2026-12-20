import assert from 'node:assert/strict'
import { clips } from '../motion/index.js'
import { shells } from '../body/shell.js'
import { joints } from '../body/rig.js'
import { digits } from '../body/digits.js'
import { handleBase, handleRotation, mic, hornAxis, cameraFrame, lens, viewAxis } from '../body/mounts.js'
import { X, V, rot, deg, side, rx } from '../body/math.js'

const points = new Map(joints.map((name) => [name, []]))
for (const { g } of shells()) {
  const { position, skinIndex } = g.attributes
  for (let i = 0; i < position.count; i++)
    points.get(joints[skinIndex.getX(i)]).push(V().fromBufferAttribute(position, i))
}
const sample = (id, frame) => clips.find((c) => c.id === id).sample(frame)
function vertices(b, selection) {
  const out = []
  for (const [name, list] of points)
    if (selection.test(name)) {
      for (const p of list) out.push(rot(b.r[name], p).add(b.p[name]))
    }
  return out
}
const right = /^(?:hand|middle|index|thumb|ring|pinky).*_r$/
const left = /^(?:hand|middle|index|thumb|ring|pinky).*_l$/
function touch(b, a, c) {
  const A = vertices(b, a),
    B = vertices(b, c)
  A.sort((p, q) => p.x - q.x)
  B.sort((p, q) => p.x - q.x)
  let distance = 0.1,
    lo = 0
  for (const p of A) {
    while (lo < B.length && B[lo].x < p.x - distance) lo++
    for (let j = lo; j < B.length && B[j].x < p.x + distance; j++) {
      const q = B[j]
      if (Math.abs(p.y - q.y) < distance && Math.abs(p.z - q.z) < distance)
        distance = Math.min(distance, p.distanceTo(q))
    }
  }
  return distance * 1000
}

const hits = [59, 90, 113, 124, 135, 146]
const claps = hits.map((t) => touch(sample('SlowClap', t), right, left))
assert(Math.max(...claps) < 1.5, 'clap contact ' + claps)
for (const t of [95, 105, 120, 140]) {
  const pose = sample('LightsOut', t)
  assert(touch(pose, right, left) < 2.6 && touch(pose, left, /^head$/) < 2, 'sleeping pose ' + t)
}

let maxAim = 0,
  maxLook = 0
for (let f = 89; f <= 139; f += 0.25) {
  const b = sample('SoundCheck', f)
  const grille = b.local('hand_r', mic)
  const lips = b.local('head', [0.098, 0.0315, 0])
  const offset = rot(b.r.head.clone().invert(), grille.sub(lips))
  assert(offset.x > 0.031 && offset.x < 0.037 && Math.hypot(offset.y, offset.z) < 0.001, 'mouthpiece ' + f)
  assert(rot(b.r.hand_r, hornAxis).angleTo(rot(b.r.head, X)) < 4 * deg, 'horn direction ' + f)
}
for (let f = 86; f <= 124; f += 0.25) {
  const b = sample('PhotoOp', f),
    center = b.local('hand_r', lens)
  const eyes = b.local('head', [0.097, 0.092, 0])
  const axis = rot(b.r.hand_r, viewAxis)
  const towards = eyes.sub(center)
  maxAim = Math.max(maxAim, axis.angleTo(towards) / deg)
  maxLook = Math.max(maxLook, rot(b.r.head, X).angleTo(towards.negate()) / deg)
  const inv = b.r.hand_r.clone().multiply(cameraFrame).invert()
  for (const tip of ['index_l', 'middle_l']) {
    const p = rot(inv, b.mark[tip].clone().sub(center))
    assert(p.y > 0 && Math.abs(p.x) < p.y * 0.7 && Math.abs(p.z) < p.y * 0.467, 'peace sign out of shot ' + f)
  }
}
assert(maxAim < 1 && maxLook < 3, 'selfie angle')
console.log('Maximum lens error', maxAim.toFixed(2), 'degrees, gaze', maxLook.toFixed(2), 'degrees')
let maxGrip = 0
for (const [id, g] of [
  ['Rimshot', 1],
  ['Rimshot', -1],
  ['PerfectTen', 1],
  ['PhotoOp', 1],
  ['SoundCheck', 1],
]) {
  const s = side(g),
    b = sample(id, clips.find((c) => c.id === id).hit)
  const wrist = b.p['hand' + s],
    inv = b.r['hand' + s].clone().invert()
  const mount = handleRotation.clone().invert()
  for (const finger of digits) {
    const cloud = vertices(b, new RegExp('^' + finger + '_0[123]' + s + '$'))
    let dist = Infinity
    for (const p of cloud) {
      p.sub(wrist).applyQuaternion(inv)
      p.z *= g
      p.sub(handleBase).applyQuaternion(mount)
      if (Math.abs(p.y) < 0.067) dist = Math.min(dist, Math.hypot(p.x, p.z))
    }
    const gap = 1000 * dist - 8.1
    assert(gap >= 0 && gap < 0.75, id + ' ' + finger + s + ' gap ' + gap)
    maxGrip = Math.max(gap, maxGrip)
  }
}
function fretDistance(b, leftHand) {
  const inv = rx(-0.366),
    origin = V(0.168, -0.216, 0.178),
    spine = b.r.spine_03.clone().invert()
  const tips = vertices(b, leftHand ? /^ring_03_l$/ : /^middle_03_r$/)
  let gap = Infinity
  for (const p of tips) {
    p.sub(b.p.spine_03).applyQuaternion(spine).sub(origin).applyQuaternion(inv)
    if (p.z < -0.689 || p.z > 0.074 || Math.abs(p.y) > 0.025) continue
    const x = 0.027 + (p.z + 0.127) * (p.z < -0.127 ? 0.0676 : 0.0448)
    gap = Math.min(gap, Math.abs(x - p.x))
  }
  return gap * 1000
}
for (const t of [38, 50, 65, 86, 108, 128, 146, 162]) {
  const b = sample('PowerChord', t)
  assert(fretDistance(b, true) < 3.2, 'fret hand ' + t)
}
for (const t of [48, 63, 83, 98, 116, 129, 141, 162]) {
  const gap = Math.min(...[-1, 0, 1, 2].map((d) => fretDistance(sample('PowerChord', t + d), false)))
  assert(gap < 3.2, 'strum ' + t + ' gap ' + gap)
}
console.log(
  'Claps, cheek, horn, selfie, fret hand and eight strums checked. Largest grip gap',
  maxGrip.toFixed(2),
  'mm',
)
