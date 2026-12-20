import { T, V, sub, rot, inv, imul } from './math.js'
import { bindPose, joints, tree } from './rig.js'
import { shells } from './shell.js'

function assert(test, message = 'Invalid GLB data') {
  if (!test) throw new Error(message)
}
function concat(buffers) {
  const target = new Uint8Array(buffers.reduce((n, b) => n + b.byteLength, 0))
  let off = 0
  for (const b of buffers) {
    target.set(b, off)
    off += b.byteLength
  }
  return target
}
const index = Object.fromEntries(joints.map((k, i) => [k, i]))
const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }
const types = { Float32Array: 5126, Uint32Array: 5125, Uint16Array: 5123, Uint8Array: 5121 }
const local = (body, joint) => {
  const parent = tree[joint]
  if (!parent) return [body.p[joint].clone(), body.r[joint].clone().normalize()]
  const inverse = inv(body.r[parent])
  return [rot(inverse, sub(body.p[joint], body.p[parent])), imul(inverse, body.r[joint]).normalize()]
}
function pad(b, byte = 0) {
  return b.length % 4 === 0 ? b : concat([b, new Uint8Array(4 - (b.length % 4)).fill(byte)])
}
function words(...values) {
  const b = new Uint8Array(values.length * 4)
  const view = new DataView(b.buffer)
  values.forEach((x, i) => view.setUint32(i * 4, x, true))
  return b
}
export class Binary {
  constructor() {
    this.parts = []
    this.size = 0
  }
  view(arr, target) {
    const buf = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)
    const view = {
      buffer: 0,
      byteOffset: this.size,
      byteLength: buf.byteLength,
      ...(target ? { target } : {}),
    }
    const bytes = pad(buf)
    this.parts.push(bytes)
    this.size += bytes.byteLength
    const d = this.data
    d.bufferViews.push(view)
    return d.bufferViews.length - 1
  }
  accessor(arr, type, { target, range = false } = {}) {
    assert(types[arr.constructor.name] && width[type])
    const d = this.data
    const acc = {
      bufferView: this.view(arr, target),
      componentType: types[arr.constructor.name],
      count: arr.length / width[type],
      type,
    }
    assert(Number.isInteger(acc.count) && acc.count > 0)
    if (arr instanceof Float32Array) assert(arr.every(Number.isFinite), 'Non-finite key')
    if (range) {
      const n = width[type],
        lo = Array(n).fill(Infinity),
        hi = Array(n).fill(-Infinity)
      for (let j = 0; j < arr.length; j++) {
        const i = j % n
        lo[i] = Math.min(lo[i], arr[j])
        hi[i] = Math.max(hi[i], arr[j])
      }
      acc.min = lo
      acc.max = hi
    }
    d.accessors.push(acc)
    return d.accessors.length - 1
  }
  bytes() {
    if (!this.data.animations?.length) delete this.data.animations
    this.data.buffers[0].byteLength = this.size
    const json = pad(new TextEncoder().encode(JSON.stringify(this.data)), 32)
    const length = 28 + json.length + this.size
    const bytes = concat([
      words(0x46546c67, 2, length, json.length, 0x4e4f534a),
      json,
      words(this.size, 0x004e4942),
      ...this.parts,
    ])
    assert(bytes.length === length, 'GLB length mismatch')
    return bytes
  }
}

export class Skin extends Binary {
  constructor(role, actor, pieces = null) {
    super()
    this.name = role
    this.pieces = pieces
    this.scale = actor.scale
    this.base = bindPose(actor.scale)
    this.data = {
      asset: { version: '2.0', generator: 'Emotes' },
      scene: 0,
      scenes: [{ name: 'Emotes', nodes: [0, joints.length] }],
      accessors: [],
      bufferViews: [],
      buffers: [{ byteLength: 0 }],
      materials: [],
      meshes: [],
      nodes: [],
      skins: [],
      animations: [],
      extras: {
        role,
        frameRate: 60,
        up: '+Y',
        forward: '+X',
        right: '+Z',
        lengthUnit: 'metre',
        scale: actor.scale,
      },
    }
    this.rig()
    if (pieces !== false) this.mesh()
  }
  rig() {
    const d = this.data,
      b = this.base
    const bind = []
    for (const k of joints) {
      const [p, q] = local(b, k)
      const children = joints.filter((v) => tree[v] === k).map((v) => index[v])
      const node = { name: k, translation: p.toArray(), rotation: q.toArray() }
      if (children.length) node.children = children
      d.nodes.push(node)
      bind.push(
        ...new T.Matrix4()
          .compose(b.p[k], b.r[k], V(1, 1, 1))
          .invert()
          .toArray(),
      )
    }
    if (this.pieces === false) {
      d.scenes[0].nodes = [0]
      delete d.meshes
      delete d.materials
      delete d.skins
      return
    }
    d.nodes.push({ name: this.name, mesh: 0, skin: 0 })
    const ibm = this.accessor(new Float32Array(bind), 'MAT4')
    d.skins.push({
      name: this.name + ' rig',
      skeleton: 0,
      joints: joints.map((_, i) => i),
      inverseBindMatrices: ibm,
    })
  }
  mesh() {
    const d = this.data,
      primitives = [],
      pos = V(),
      norm = V(),
      b = this.base
    const vertex = (array, type, range = false) => this.accessor(array, type, { target: 34962, range })
    for (const { g, material } of this.pieces ?? shells()) {
      const { position, normal, skinWeight, skinIndex, color } = g.attributes
      const p = new Float32Array(3 * position.count),
        n = new Float32Array(3 * position.count)
      for (let i = 0; i < position.count; i++) {
        const key = joints[skinIndex.getX(i)]
        const point = pos
          .fromBufferAttribute(position, i)
          .multiplyScalar(this.scale)
          .applyQuaternion(b.r[key])
          .add(b.p[key])
        const direction = norm.fromBufferAttribute(normal, i).applyQuaternion(b.r[key]).normalize()
        if (direction.lengthSq() < 0.01) direction.set(0, 1, 0)
        point.toArray(p, 3 * i)
        direction.toArray(n, 3 * i)
      }
      const attrs = {
        POSITION: vertex(p, 'VEC3', true),
        NORMAL: vertex(n, 'VEC3'),
        COLOR_0: vertex(color.array, 'VEC3'),
        JOINTS_0: vertex(skinIndex.array, 'VEC4'),
        WEIGHTS_0: vertex(skinWeight.array, 'VEC4'),
      }
      const mat = d.materials.length
      d.materials.push({
        name: material.name,
        pbrMetallicRoughness: { metallicFactor: material.metalness, roughnessFactor: material.roughness },
      })
      primitives.push({
        attributes: attrs,
        material: mat,
        indices: this.accessor(g.index.array, 'SCALAR', { target: 34963 }),
        mode: 4,
      })
    }
    d.meshes.push({ name: this.name + ' panels', primitives })
  }
  add(take, poses) {
    const { id, label, frames } = take
    assert(poses.length === frames + 1, 'Wrong sample count')
    assert(!this.data.animations.some((a) => a.name === id))
    const clip = {
      name: id,
      channels: [],
      samplers: [],
      extras: {
        label,
        frameRate: 60,
        frames,
        role: take.role ?? 'solo',
        cycle: !!take.cycle,
        space: take.space ?? 'stage',
        seconds: take.duration,
        moment: take.hit,
        ...(take.partner ? { partner: take.partner, spacing: take.spacing } : {}),
      },
    }
    const input = this.accessor(
      Float32Array.from(poses, (_, i) => i / 60),
      'SCALAR',
      { range: true },
    )
    const channel = (node, path, data, type) => {
      const output = this.accessor(data, type)
      clip.channels.push({ sampler: clip.samplers.length, target: { node, path } })
      clip.samplers.push({ input, output, interpolation: 'LINEAR' })
    }
    for (const k of joints) {
      const ix = index[k],
        fixed = ix > 1
      const p0 = V(...this.data.nodes[ix].translation)
      const rotation = new Float32Array(poses.length * 4)
      const translation = fixed ? null : new Float32Array(poses.length * 3)
      let previous
      for (let i = 0; i < poses.length; i++) {
        const a = poses[i]
        assert(this.scale === a.scale, 'Scale change within a take')
        const [p, q] = local(a, k)
        if (fixed)
          assert(
            p.distanceTo(p0) < 1e-6,
            'Local offset mismatch ' + id + ' ' + k + ' ' + i + ' ' + p.distanceTo(p0),
          )
        else p.toArray(translation, 3 * i)
        if (previous && previous.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w)
        q.toArray(rotation, 4 * i)
        previous = q
      }
      if (translation) channel(ix, 'translation', translation, 'VEC3')
      channel(ix, 'rotation', rotation, 'VEC4')
    }
    this.data.animations.push(clip)
  }
}

export function sampleTake(clip) {
  return Array.from({ length: clip.frames + 1 }, (_, i) => clip.at(i / 60))
}

export function encodeClips(role, pieces, takes) {
  if (!takes.length) throw Error('Choose at least one motion')
  const skin = new Skin(role, takes[0].at(0), pieces)
  for (const clip of takes) skin.add(clip, sampleTake(clip))
  return skin.bytes()
}
