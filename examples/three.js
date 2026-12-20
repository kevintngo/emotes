import { AnimationMixer, Group, LoopOnce, LoopRepeat } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

export async function loadEmotes(base = new URL('../pack/', import.meta.url)) {
  const root = new URL(base, import.meta.url)
  const [gltf, catalog] = await Promise.all([
    new GLTFLoader().loadAsync(new URL('Emotes.glb', root).href),
    fetch(new URL('catalog.json', root)).then((r) => {
      if (!r.ok) throw Error('Could not load catalog.json (' + r.status + ')')
      return r.json()
    }),
  ])
  return library(gltf, catalog, root)
}

export function library(gltf, catalog, base = new URL('../pack/', import.meta.url)) {
  const attachments = new Map()
  let propsFile
  async function loadProps(source = new URL('Props.glb', base)) {
    if (!propsFile) {
      propsFile = (async () => {
        const asset = source.scene ? source : await new GLTFLoader().loadAsync(String(source))
        asset.scene.traverse((node) => {
          const { clip, bone } = node.userData
          if (!clip || !bone) return
          if (!attachments.has(clip)) attachments.set(clip, [])
          attachments.get(clip).push({ bone, node })
        })
      })().catch((err) => {
        propsFile = undefined
        throw err
      })
    }
    return propsFile
  }
  const byName = new Map(gltf.animations.map((a) => [a.name, a]))
  const choices = new Map(catalog.emotes.map((e) => [e.id, e]))
  function create(id, { loop = false, props = true } = {}) {
    const entry = choices.get(id)
    if (!entry) throw new Error('Unknown emote ' + id)
    const group = new Group(),
      mixer = new AnimationMixer(group)
    group.name = id
    const placement = entry.placement ?? [{ id: entry.clips[0], z: 0, yaw: 0 }]
    const actors = placement.map(({ id, z, yaw }) => {
      const clip = byName.get(id)
      if (!clip) throw new Error('Missing clip ' + id)
      const actor = clone(gltf.scene)
      actor.name = id
      actor.position.z = z
      actor.rotation.y = (yaw * Math.PI) / 180
      actor.traverse((node) => {
        if (node.isSkinnedMesh) node.frustumCulled = false
      })
      if (props) {
        for (const { bone, node } of attachments.get(id) ?? []) {
          const joint = actor.getObjectByName(bone)
          if (!joint?.isBone) throw Error('Missing joint ' + bone)
          joint.add(node.clone(true))
        }
      }
      group.add(actor)
      const action = mixer.clipAction(clip, actor)
      action.clampWhenFinished = true
      action.setLoop(loop ? LoopRepeat : LoopOnce, loop ? Infinity : 1)
      action.play()
      return { actor, clip, action }
    })
    mixer.update(0)
    function restart() {
      for (const { action } of actors) action.reset().play()
      mixer.setTime(0)
    }
    return {
      group,
      mixer,
      actors,
      duration: entry.frames / catalog.frameRate,
      update: (seconds) => mixer.update(seconds),
      restart,
      seek(seconds) {
        restart()
        mixer.setTime(Math.max(seconds, 0))
      },
      remove() {
        group.removeFromParent()
        mixer.stopAllAction()
        for (const { actor } of actors) {
          mixer.uncacheRoot(actor)
          actor.traverse((node) => {
            if (node.isSkinnedMesh) node.skeleton.dispose()
          })
        }
        group.clear()
      },
    }
  }
  return {
    catalog,
    create,
    loadProps,
    dispose() {
      const unique = new Set()
      const collect = (node) => {
        if (!node.isMesh) return
        unique.add(node.geometry)
        for (const mat of [].concat(node.material)) {
          unique.add(mat)
          for (const value of Object.values(mat)) if (value?.isTexture) unique.add(value)
        }
        if (node.isSkinnedMesh) unique.add(node.skeleton)
      }
      gltf.scene.traverse(collect)
      for (const list of attachments.values()) for (const { node } of list) node.traverse(collect)
      attachments.clear()
      for (const object of unique) object.dispose()
    },
  }
}
