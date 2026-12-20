import assert from 'node:assert/strict'
import { Matrix4, Uint8BufferAttribute } from 'three'
import { joints } from '../body/rig.js'
import { shells } from '../body/shell.js'
import { accessories } from '../body/props.js'
import { clips } from '../motion/index.js'
import { reels } from '../web/film.js'
import { clearance } from './clearance.mjs'

const samples = Number(process.env.SUBSTEPS ?? 1)
assert(Number.isInteger(samples) && samples > 0)
const identity = new Matrix4()
const transform = (actor) => new Matrix4().makeRotationY(actor.yaw).setPosition(actor.x ?? 0, 0, actor.z)
const check = (bone, joint) =>
  bone !== joint && !(bone === 'spine_01' && (joint === 'spine_02' || joint === 'pelvis'))
function pieces(id) {
  return accessories(id).flatMap(({ bone, object }) => {
    const index = joints.indexOf(bone)
    assert(index >= 0)
    return object.children.map((mesh) => {
      const g = mesh.geometry.clone()
      const attrs = g.attributes
      assert.equal(attrs.position.count, attrs.uv.count)
      for (const a of Object.values(attrs)) assert(a.array.every(Number.isFinite))
      g.setAttribute(
        'skinIndex',
        new Uint8BufferAttribute(new Uint8Array(attrs.position.count).fill(index), 1),
      )
      return { g }
    })
  })
}
let tested = 0
for (const [k, clip] of clips.entries()) {
  const parts = pieces(clip.id)
  if (!parts.length) continue
  const shape = shells()
  const checks = Object.values(Object.groupBy(parts, ({ g }) => g.attributes.skinIndex.getX(0))).map((part) =>
    clearance(true, part, shape, check),
  )
  const self = (pose) => checks.flatMap((check) => check(pose, pose, identity, identity))
  const other = clip.partner && clearance(true, parts, shells().concat(pieces(clip.partner)))
  const { film, sections } = reels.find((r) => r.sections.some((s) => s.ids.includes(k)))
  const section = sections.find((s) => s.ids.includes(k))
  function verify(hits, frame) {
    if (hits.length) throw Error(clip.id + ' contact at ' + frame + ' ' + JSON.stringify(hits))
    tested++
  }
  for (let f = 0; f <= clip.frames * samples; f++) {
    const body = clip.sample(f / samples)
    verify(self(body), f / samples)
  }
  const offset = section.starts[section.ids.indexOf(k)] ?? section.starts[0]
  for (let f = 0; f < section.length * samples; f++) {
    const frame = section.start + f / samples
    const { actors } = film(frame)
    const a = actors.find((u) => u.id === clip.id)
    if (f / samples < offset || f / samples > offset + clip.frames) verify(self(a.pose), frame)
    if (other) {
      const b = actors.find((u) => u.id === clip.partner)
      verify(other(a.pose, b.pose, transform(a), transform(b)), frame)
    }
  }
  console.log(clip.id, 'clear')
}
console.log(tested, 'prop clearance checks')
