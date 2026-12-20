import { Matrix4, Vector3 } from 'three'
import { loadEmotes } from '../examples/three.js'
import { clips } from '../motion/index.js'
import { accessories } from '../body/props.js'

function check(test, label) {
  if (!test) throw Error('Prop check failed for ' + label)
}
function meshes(group) {
  const pieces = []
  group.traverse((o) => {
    if (o.isMesh) pieces.push(o)
  })
  return pieces
}
window.checkProps = async () => {
  const bank = await loadEmotes(new URL('pack/', location.href))
  await Promise.all([bank.loadProps(), bank.loadProps()])
  let count = 0,
    poses = 0,
    vertexError = 0,
    worst = 0
  const unit = new Vector3(1, 1, 1),
    mat = new Matrix4()
  for (const entry of bank.catalog.emotes) {
    const take = bank.create(entry.id)
    const blank = bank.create(entry.id, { props: false })
    const pairs = []
    for (const { actor, clip } of take.actors) {
      const source = clips.find((c) => c.id === clip.name)
      const expected = bank.catalog.clips.find((c) => c.id === clip.name).props
      check(expected.length === accessories(clip.name).length, clip.name)
      for (const { bone, object } of accessories(clip.name)) {
        const key = clip.name + '_' + bone
        check(
          expected.some((p) => p.bone === bone && p.node === key && p.label === object.name),
          key + ' catalog',
        )
        const part = actor.getObjectByName(key)
        check(part && part.parent.name === bone && part.parent.isBone, key)
        check(!blank.group.getObjectByName(key), key + ' hidden')
        const nodes = meshes(part)
        check(nodes.length === object.children.length, key + ' materials')
        for (const [i, m] of nodes.entries()) {
          const orig = object.children[i]
          for (const attr of ['position', 'uv']) {
            if (attr === 'uv' && !orig.material.map) continue
            const a = m.geometry.attributes[attr].array,
              b = orig.geometry.attributes[attr].array
            const error = a.reduce((v, x, j) => Math.max(v, Math.abs(x - b[j])), 0)
            vertexError = Math.max(vertexError, error)
            check(a.length === b.length && error < 1e-6, key + ' ' + attr + ' difference ' + error)
          }
          if (orig.material.map)
            for (const k of ['map', 'normalMap', 'roughnessMap']) {
              const t = m.material[k]
              check(
                t?.image?.width === 256 &&
                  t.image.height === 256 &&
                  !t.flipY &&
                  t.colorSpace === orig.material[k].colorSpace,
                key + ' ' + k,
              )
            }
        }
        pairs.push({ source, actor, bone, part })
        count++
      }
    }
    if (pairs.length)
      for (let f = 0; f <= entry.frames; f++) {
        if (f) take.update(1 / 60)
        take.group.updateMatrixWorld(true)
        for (const { source, actor, bone, part } of pairs) {
          const b = source.sample(f)
          mat.compose(b.p[bone], b.r[bone], unit).premultiply(actor.matrixWorld)
          for (let j = 0; j < 16; j++)
            worst = Math.max(worst, Math.abs(mat.elements[j] - part.matrixWorld.elements[j]))
          poses++
        }
      }
    take.remove()
    blank.remove()
  }
  bank.dispose()
  check(count > 0 && worst < 1e-4, 'world transforms ' + worst)
  return { count, poses, worst, vertexError }
}
