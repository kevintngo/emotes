import { crc32, deflateSync } from 'node:zlib'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Binary } from '../body/glb.js'
import { T, V, PI } from '../body/math.js'
import { accessories } from '../body/props.js'
import { bindPose } from '../body/rig.js'
import { clips } from '../motion/index.js'

function png({ width, height, data }) {
  const word = (x) => {
    const b = Buffer.alloc(4)
    b.writeUInt32BE(x)
    return b
  }
  const chunk = (type, payload) => {
    const b = Buffer.concat([Buffer.from(type), payload])
    return Buffer.concat([word(payload.length), b, word(crc32(b))])
  }
  const rows = Buffer.alloc(height * (width * 3 + 1))
  for (let i = 0; i < height; i++)
    for (let j = 0; j < width; j++) {
      const from = (i * width + j) * 4
      const to = i * (3 * width + 1) + j * 3 + 1
      rows[to] = data[from]
      rows[to + 1] = data[from + 1]
      rows[to + 2] = data[from + 2]
    }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', Buffer.concat([word(width), word(height), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const pose = bindPose()
class Collection extends Binary {
  constructor() {
    super()
    this.data = {
      asset: { version: '2.0', generator: 'Emotes' },
      scene: 0,
      scenes: [{ name: 'Accessories', nodes: [] }],
      nodes: [],
      meshes: [],
      materials: [],
      images: [],
      textures: [],
      samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }],
      accessors: [],
      bufferViews: [],
      buffers: [{ byteLength: 0 }],
      extras: { lengthUnit: 'metre', up: '+Y', forward: '+X', coordinates: 'bone-local' },
    }
    this.maps = new Map()
    this.mats = new Map()
  }
  texture(t) {
    if (this.maps.has(t)) return this.maps.get(t)
    const d = this.data,
      index = d.textures.length
    d.images.push({ name: t.name, mimeType: 'image/png', bufferView: this.view(png(t.image)) })
    d.textures.push({ sampler: 0, source: index })
    this.maps.set(t, index)
    return index
  }
  material(m) {
    if (this.mats.has(m)) return this.mats.get(m)
    const d = this.data,
      pbr = {
        baseColorFactor: [...m.color.toArray(), 1],
        metallicFactor: m.metalness,
        roughnessFactor: m.roughness,
      }
    const mat = { name: m.name, pbrMetallicRoughness: pbr, doubleSided: true }
    if (m.map) pbr.baseColorTexture = { index: this.texture(m.map) }
    if (m.normalMap) mat.normalTexture = { index: this.texture(m.normalMap) }
    if (m.roughnessMap) pbr.metallicRoughnessTexture = { index: this.texture(m.roughnessMap) }
    d.materials.push(mat)
    this.mats.set(m, d.materials.length - 1)
    return d.materials.length - 1
  }
  mesh(o) {
    const g = o.geometry.clone()
    const { position, normal, uv, color } = g.attributes
    const v = V(),
      n = V()
    for (let i = 0; i < normal.count; i++) {
      n.fromBufferAttribute(normal, i).normalize()
      if (!n.lengthSq()) n.set(0, 1, 0)
      normal.setXYZ(i, n.x, n.y, n.z)
    }
    const attr = (a, type, range = false) => this.accessor(a, type, { target: 34962, range })
    const attrs = {
      POSITION: attr(position.array, 'VEC3', true),
      NORMAL: attr(normal.array, 'VEC3'),
      COLOR_0: attr(
        color.array.map((x) => Math.min(x, 1)),
        'VEC3',
      ),
    }
    if (o.material.map) {
      g.computeTangents()
      const t = g.attributes.tangent
      for (let i = 0; i < t.count; i++) {
        n.fromBufferAttribute(normal, i)
        v.fromBufferAttribute(t, i).projectOnPlane(n)
        if (v.lengthSq() < 1e-9) v.set(0, Math.abs(n.y) < 0.9 ? 1 : 0, Math.abs(n.y) < 0.9 ? 0 : 1).cross(n)
        v.normalize()
        t.setXYZW(i, v.x, v.y, v.z, t.getW(i) < 0 ? -1 : 1)
      }
      attrs.TANGENT = attr(t.array, 'VEC4')
      attrs.TEXCOORD_0 = attr(uv.array, 'VEC2')
    }
    return {
      attributes: attrs,
      material: this.material(o.material),
      indices: this.accessor(g.index.array, 'SCALAR', { target: 34963 }),
    }
  }
  rack(list, y) {
    const parts = list.map(({ object, bone, clip }, i) => {
      const q = new T.Quaternion().setFromEuler(new T.Euler(0.16, -PI / 2 + (i % 2 === 0 ? 0.31 : -0.31), 0))
      const box = new T.Box3()
      const p = V()
      for (const child of object.children) {
        const attr = child.geometry.attributes.position
        for (let j = 0; j < attr.count; j++)
          box.expandByPoint(p.fromBufferAttribute(attr, j).applyQuaternion(q))
      }
      return { clip, bone, object, q, center: box.getCenter(V()), w: box.getSize(V()).x }
    })
    const padding = (1.245 - parts.reduce((s, u) => s + u.w, 0)) / parts.length
    let x = -0.6225 + padding / 2
    const d = this.data
    for (const { clip, bone, object, q, center, w } of parts) {
      const id = clip + '_' + bone
      const pos = V(x + w / 2, y, 0).sub(center)
      const slot = d.nodes.length
      d.scenes[0].nodes.push(slot)
      d.nodes.push({
        name: 'Display_' + id,
        translation: pos.toArray(),
        rotation: q.toArray(),
        children: [slot + 1],
      })
      d.nodes.push({
        name: id,
        extras: { clip, bone, label: object.name, bindRotation: pose.r[bone].toArray() },
        mesh: d.meshes.length,
      })
      d.meshes.push({ name: object.name, primitives: object.children.map((o) => this.mesh(o)) })
      x += w + padding
    }
  }
}

export function propLibrary() {
  const pack = new Collection()
  const items = clips.flatMap((c) => accessories(c.id).map((a) => ({ ...a, clip: c.id })))
  const cuffs = (a) => a.bone.startsWith('lowerarm')
  const large = (a) => a.clip.startsWith('QuickDraw') || a.clip === 'PocketBeat'
  const order = ['QuickDrawA', 'PocketBeat', 'QuickDrawB']
  pack.rack(
    items.filter(large).sort((a, b) => order.indexOf(a.clip) - order.indexOf(b.clip)),
    0.43,
  )
  pack.rack(
    items.filter((a) => !cuffs(a) && !large(a)),
    0.218,
  )
  pack.rack(items.filter(cuffs), 0.057)
  return pack.bytes()
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const out = process.argv[2] ?? 'pack/Props.glb'
  const b = propLibrary()
  await writeFile(out, b)
  console.log('Exported', out, b.length)
}
