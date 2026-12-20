import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { clips } from '../motion/index.js'
import { joints, bindPose } from '../body/rig.js'
const names = process.argv.slice(2)
if (!names.length || names.some((name) => !['blend', 'unreal'].includes(name)))
  throw Error('Choose blend, unreal or both after running the corresponding native checker.')
const pose = bindPose()
const inverse = Object.fromEntries(joints.map((k) => [k, pose.r[k].clone().invert()]))
const point = new Vector3()
const turn = new Quaternion()
const target = new Quaternion()
const firstPoint = new Vector3()
const firstTurn = new Quaternion()
const root = 'work/verify/'
const stride = joints.length * 7
const deg = 180 / Math.PI
for (const name of names) {
  const bytes = await readFile(root + name + '.bin')
  assert.equal(bytes.length, clips.reduce((n, c) => n + c.frames + 1, 0) * stride * 4)
  const data = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4)
  const stats = {}
  let offset = 0
  for (const clip of clips) {
    const frames = clip.frames
    const row = (stats[clip.id] = { maxMM: 0, maxDeg: 0, seamMM: 0, seamDeg: 0 })
    for (let i = 0; i <= frames; i++) {
      const sample = clip.at(i / 60)
      for (const k of joints) {
        point.fromArray(data, offset)
        turn.fromArray(data, offset + 3).normalize()
        target.copy(sample.r[k]).multiply(inverse[k]).normalize()
        row.maxMM = Math.max(row.maxMM, point.distanceTo(sample.p[k]) * 1000)
        row.maxDeg = Math.max(row.maxDeg, turn.angleTo(target) * deg)
        if (i === frames) {
          const index = offset - frames * stride
          firstPoint.fromArray(data, index)
          firstTurn.fromArray(data, index + 3).normalize()
          row.seamMM = Math.max(row.seamMM, firstPoint.distanceTo(point) * 1000)
          row.seamDeg = Math.max(row.seamDeg, firstTurn.angleTo(turn) * deg)
        }
        offset += 7
      }
    }
  }
  const summary = Object.fromEntries(
    Object.keys(stats[clips[0].id]).map((k) => [k, Math.max(...Object.values(stats).map((r) => r[k]))]),
  )
  await writeFile(root + name + '.json', JSON.stringify({ summary, clips: stats }, null, 2) + '\n')
  console.log(name, offset / 7, 'samples', summary)
  const limit = name === 'blend' ? [0.01, 0.01] : [0.05, 0.08]
  assert(summary.maxMM < limit[0] && summary.maxDeg < limit[1], name + ' pose mismatch')
  assert(summary.seamMM < 0.01 && summary.seamDeg < 0.01, name + ' seam mismatch')
}
