import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { joints, tree } from '../body/rig.js'
import { shells } from '../body/shell.js'
import { V, deg, side, both } from '../body/math.js'
import { clips, emotes } from '../motion/index.js'
import { clearance } from './clearance.mjs'
import { original, reels } from '../web/film.js'

const samples = Number(process.env.SUBSTEPS ?? 2)
assert(Number.isInteger(samples) && samples > 0)
assert.equal(new Set(clips.map((c) => c.id)).size, clips.length)
assert.equal(
  emotes.reduce((n, item) => n + item.takes.length, 0),
  clips.length,
)
const pieces = shells()
const self = clearance(false, pieces)
const testPair = clearance(true, pieces, pieces)
const points = Object.fromEntries(joints.map((k) => [k, []]))
for (const { g } of pieces) {
  const { position, skinIndex } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const name = joints[skinIndex.getX(i)]
    if (/foot|ball|middle|index|ring|pinky|thumb|hand/.test(name))
      points[name].push(V().fromBufferAttribute(position, i))
  }
}
const pairTransforms = (e) =>
  [1, -1].map((sign) =>
    new Matrix4().makeRotationY(Math.PI * 0.5 * sign).setPosition(0, 0, e.spacing * 0.5 * sign),
  )
const rest = clips[0].sample(0)
let minSole = Infinity,
  maxGap = 0,
  speed = 0,
  bend = 0,
  poses = 0
const step = V(),
  matrix = new Matrix4(),
  unit = V(1, 1, 1)
function boundary(body, key, axis, sign) {
  matrix.compose(body.p[key], body.r[key], unit)
  let value = -Infinity
  for (const p of points[key]) value = Math.max(value, sign * step.copy(p).applyMatrix4(matrix)[axis])
  return value
}
for (const c of clips) {
  const active = joints.filter((k) => !/(index|middle|ring|pinky|thumb)/.test(k))
  let last, previous
  assert(c.hit > 0 && c.hit < c.frames)
  for (let i = 0; i <= c.frames * samples; i++) {
    const f = i / samples
    const b = c.sample(f)
    poses++
    for (const [k, p] of Object.entries(b.p)) {
      assert(Number.isFinite(p.lengthSq()) && Math.abs(b.r[k].length() - 1) < 1e-6, c.id + ' matrix ' + k)
      if (f === 0 || f === c.frames) {
        assert(p.distanceTo(rest.p[k]) < 1e-6, c.id + ' ' + k + ' displaced at rest')
        assert(b.r[k].angleTo(rest.r[k]) < 1e-6, c.id + ' ' + k + ' rotated at rest')
      }
    }
    assert(Math.max(...Object.values(b.err)) < 1e-6, c.id + ' reach ' + f)
    const local = {}
    for (const k of active) {
      local[k] = tree[k] ? b.r[tree[k]].clone().invert().multiply(b.r[k]) : b.r[k]
      if (last) {
        const d = (local[k].angleTo(last[k]) * samples) / deg
        assert(d < 20, c.id + ' speed ' + k + ' ' + f + ' ' + d)
        speed = Math.max(speed, d)
      }
    }
    for (const [j, g] of both.entries()) {
      const s = side(g),
        foot = b.shoes[j]
      const d =
        V(1, 0, 0)
          .applyQuaternion(b.r['hand' + s])
          .angleTo(V(0, -1, 0).applyQuaternion(b.r['lowerarm' + s])) / deg
      bend = Math.max(bend, d)
      assert(d < 71, c.id + ' wrist ' + f)
      const old = previous?.shoes[j]
      if (old && foot.lift === 0 && old.lift === 0) {
        assert(
          Math.abs(foot.x - old.x) + Math.abs(foot.z - old.z) + Math.abs(foot.yaw - old.yaw) < 1e-7,
          c.id + ' sliding ' + s + ' ' + f,
        )
      }
      if (i % samples === 0) {
        const y = -Math.max(boundary(b, 'foot' + s, 'y', -1), boundary(b, 'ball' + s, 'y', -1))
        minSole = Math.min(minSole, y)
        maxGap = Math.max(maxGap, Math.abs(y - foot.lift))
      }
    }
    const flying = c.air.some(([a, z]) => f > a && f < z)
    assert.equal(
      b.shoes.every((s) => s.lift > 0),
      flying,
      c.id + ' ground ' + f,
    )
    const hits = self(b)
    assert(!hits.length, c.id + ' collision ' + f + ' ' + hits.join())
    previous = b
    last = local
  }
}
console.log(
  poses,
  'poses, peak rotation',
  speed.toFixed(2),
  'deg/frame, wrist bend',
  bend.toFixed(2),
  'degrees',
)
console.log('Sole', minSole * 1000, 'mm, max error', maxGap * 1000, 'mm')
assert(minSole > -0.0005 && maxGap < 0.0015)
for (const e of emotes.filter((v) => v.spacing)) {
  const [a, b] = e.takes
  const [x, y] = pairTransforms(e)
  assert.equal(a.frames, b.frames)
  assert.equal(a.partner, b.id)
  assert.equal(b.partner, a.id)
  for (let i = 0; i <= samples * a.frames; i++) {
    const f = i / samples
    const hits = testPair(a.sample(f), b.sample(f), x, y)
    assert(!hits.length, e.id + ' collision ' + f + ' ' + hits.join())
  }
  if (e.id === 'Shockwave' || e.id === 'HighFlyers') {
    let gap = e.spacing
    for (const [j, c] of e.takes.entries()) {
      const hand = c.sample(c.hit),
        suffix = j ? '_l' : '_r'
      const parts = joints.filter((k) => k.endsWith(suffix) && (k.includes('_0') || k.startsWith('hand')))
      gap -= Math.max(...parts.map((k) => boundary(hand, k, 'x', 1)))
    }
    console.log(e.label + ' hand gap', (1000 * gap).toFixed(2), 'mm')
    assert(gap >= 0 && gap < 0.004)
  }
}
assert.deepEqual(
  reels.flatMap((r) => r.sections.flatMap((s) => s.ids)).sort((a, b) => a - b),
  clips.map((_, i) => i),
)
const draw = original.sections.findIndex((s) => clips[s.ids[0]].id === 'QuickDrawA')
assert(draw >= 0 && clips[original.sections[draw + 1]?.ids[0]]?.id === 'ShockwaveA')
for (const s of original.sections.filter((s) => s.ids.length === 2)) {
  for (const id of s.ids) assert.equal(s.starts[0] + clips[id].hit, 96)
}
for (const { film, frames, sections } of reels) {
  for (const s of sections)
    for (const [i, k] of s.ids.entries()) {
      const start = s.starts[i] ?? s.starts[0]
      assert(start >= 0 && start + clips[k].frames <= s.length, clips[k].id + ' timing')
    }
  for (let f = 0; f < frames; f++) {
    const { actors } = film(f)
    const roots = actors.map((a) => new Matrix4().makeRotationY(a.yaw).setPosition(a.x ?? 0, 0, a.z))
    for (let [j, a] of actors.entries()) {
      assert(!self(a.pose).length, 'Film contact ' + f)
      if (j)
        assert(!testPair(actors[j - 1].pose, a.pose, roots[j - 1], roots[j]).length, 'Film interaction ' + f)
    }
  }
  console.log(frames, 'film frames checked')
}
