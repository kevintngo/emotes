import { accessories } from '../body/props.js'
import { propLibrary } from './props.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { clips, emotes } from '../motion/index.js'
import { joints, tree } from '../body/rig.js'
import { Skin, sampleTake } from '../body/glb.js'
const pack = 'pack'
await mkdir(pack + '/clips', { recursive: true })
const catalog = {
  name: 'Emotes',
  frameRate: 60,
  unit: 'meter',
  up: '+Y',
  forward: '+X',
  right: '+Z',
  space: 'in-place',
  skeleton: joints.map((name) => ({ name, parent: tree[name] })),
  emotes: emotes.map(({ id, label, takes, spacing, hit, frames }) => ({
    id,
    label,
    type: takes.length === 2 ? 'pair' : 'solo',
    clips: takes.map((c) => c.id),
    frames,
    hit,
    previewYaw: takes[0].yaw,
    ...(spacing
      ? {
          spacing,
          placement: takes.map((c, i) => ({ id: c.id, z: (i ? -1 : 1) * spacing * 0.5, yaw: i ? -90 : 90 })),
        }
      : {}),
  })),
  clips: clips.map(({ id, label, frames, duration, hit, cue, role, partner, spacing, air }) => ({
    id,
    label,
    role: role ?? 'solo',
    frames,
    samples: frames + 1,
    duration,
    hit,
    cue,
    partner,
    spacing,
    ...(air.length ? { air } : {}),
    props: accessories(id).map(({ bone, object }) => ({ bone, node: id + '_' + bone, label: object.name })),
    glb: 'clips/' + id + '.glb',
    fbx: 'FBX/A_' + id + '.fbx',
  })),
}
const all = new Skin('Dummy', clips[0].sample(0))
for (const clip of clips) {
  const poses = sampleTake(clip)
  all.add(clip, poses)
  const file = new Skin('Dummy', poses[0], false)
  file.add(clip, poses)
  await writeFile(pack + '/clips/' + clip.id + '.glb', file.bytes())
}
await writeFile(pack + '/Emotes.glb', all.bytes())
await writeFile(pack + '/Props.glb', propLibrary())
await writeFile(pack + '/catalog.json', JSON.stringify(catalog, null, 2) + '\n')
console.log(catalog.emotes.length, 'emotes,', clips.length, 'clips,', joints.length, 'joints')
