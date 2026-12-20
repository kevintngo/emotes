import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { AnimationMixer, Vector3, Quaternion } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clips, emotes } from '../motion/index.js'
import { joints } from '../body/rig.js'
import { library } from '../examples/three.js'
async function load(name) {
  const bytes = await readFile('pack/' + name)
  return new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
}
const rig = await load('Emotes.glb')
const catalog = JSON.parse(await readFile('pack/catalog.json', 'utf8'))
assert.equal(clips.length, rig.animations.length)
assert.equal(clips.length, catalog.clips.length)
assert.equal(catalog.emotes.length, emotes.length)
const pack = library(rig, catalog)
let position = 0,
  rotation = 0,
  total = 0
for (const [i, clip] of clips.entries()) {
  const take = rig.animations[i]
  const c = catalog.clips[i]
  assert.equal(c.id, clip.id)
  assert.equal(c.frames, clip.frames)
  assert.equal(take.name, clip.id)
  assert(Math.abs(take.duration - clip.duration) < 1e-6)
  const isolated = await load(c.glb)
  const single = isolated.animations[0]
  assert.equal(single.name, clip.id)
  assert.equal(single.tracks.length, joints.length + 2)
  assert.equal(isolated.animations.length, 1)
  assert.equal(take.tracks.length, single.tracks.length)
  for (let j = 0; j < take.tracks.length; j++) {
    assert.equal(single.tracks[j].name, take.tracks[j].name)
    assert.deepEqual(single.tracks[j].times, take.tracks[j].times)
    assert.deepEqual(single.tracks[j].values, take.tracks[j].values)
  }
  const mixer = new AnimationMixer(rig.scene)
  const bones = joints.map((k) => rig.scene.getObjectByName(k))
  const action = mixer.clipAction(single)
  action.play()
  for (let f = 0; f <= clip.frames; f++) {
    mixer.setTime(f / 60)
    rig.scene.updateMatrixWorld(true)
    const expected = clip.sample(f)
    for (const [j, k] of joints.entries()) {
      const m = bones[j].matrixWorld
      const p = new Vector3().setFromMatrixPosition(m)
      const q = new Quaternion().setFromRotationMatrix(m).normalize()
      position = Math.max(position, p.distanceTo(expected.p[k]) * 1000)
      rotation = Math.max(rotation, (q.angleTo(expected.r[k]) * 180) / Math.PI)
      total++
    }
  }
  mixer.stopAllAction()
  mixer.uncacheRoot(rig.scene)
}
assert(position < 0.02 && rotation < 0.002, JSON.stringify({ position, rotation }))
assert.throws(() => pack.create('unknown'))
for (const entry of emotes) {
  const item = pack.create(entry.id)
  const controls = pack.create(entry.id, { loop: true })
  assert.equal(item.actors.length, entry.takes.length)
  for (const actor of item.actors) assert(!controls.actors.includes(actor))
  item.update(entry.hit / 60)
  controls.update(entry.hit / 60 + item.duration)
  item.group.updateMatrixWorld(true)
  controls.group.updateMatrixWorld(true)
  for (let j = 0; j < item.actors.length; j++) {
    const a = item.actors[j],
      b = controls.actors[j]
    assert.equal(a.clip.name, entry.takes[j].id)
    assert(a.actor.getObjectByName('pelvis').isBone)
    assert.notEqual(a.actor.getObjectByName('pelvis'), b.actor.getObjectByName('pelvis'))
    for (let k of joints) {
      const src = a.actor.getObjectByName(k),
        dst = b.actor.getObjectByName(k)
      assert(src.position.distanceTo(dst.position) < 1e-5)
      assert(src.quaternion.clone().normalize().angleTo(dst.quaternion.clone().normalize()) < 1e-4)
    }
    if (entry.spacing) assert(Math.abs(a.actor.position.z * 2 * (j === 0 ? 1 : -1) - entry.spacing) < 1e-6)
  }
  item.update(6)
  assert(item.actors.every((a) => a.action.paused))
  item.restart()
  assert(item.actors.every((a) => a.action.isRunning()))
  item.seek(item.duration * 0.25)
  assert(item.actors.every((a) => Math.abs(a.action.time - item.duration * 0.25) < 1e-6))
  item.remove()
  controls.remove()
}
pack.dispose()
console.log('Three.js', total, 'joint samples', position.toFixed(6), 'mm', rotation.toFixed(6), 'degrees')
