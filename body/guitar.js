import { T, V, PI } from './math.js'
import { piece, group, line, surface, box, oval, trim } from './tailor.js'
import { button } from './handheld.js'
import { solid, fabric } from './surfaces.js'

const body = [
  [0.02, 0.203],
  [0.084, 0.183],
  [0.126, 0.126],
  [0.129, 0.064],
  [0.099, -0.004],
  [0.084, -0.047],
  [0.114, -0.115],
  [0.113, -0.17],
  [0.078, -0.21],
  [0.055, -0.188],
  [0.053, -0.135],
  [0.034, -0.118],
  [0.014, -0.158],
  [-0.036, -0.154],
  [-0.055, -0.116],
  [-0.092, -0.114],
  [-0.109, -0.156],
  [-0.124, -0.147],
  [-0.111, -0.069],
  [-0.079, -0.022],
  [-0.126, 0.061],
  [-0.136, 0.117],
  [-0.091, 0.18],
  [-0.039, 0.201],
]
const pick = [
  [0.065, 0.036],
  [0.057, -0.043],
  [0.08, -0.106],
  [0.077, -0.163],
  [0.06, -0.125],
  [0.025, -0.112],
  [-0.034, -0.11],
  [-0.067, -0.081],
  [-0.054, -0.034],
  [-0.057, 0.011],
  [-0.092, 0.085],
  [-0.063, 0.118],
  [-0.035, 0.068],
]
function refineCap(geometry) {
  const points = Array.from({ length: geometry.attributes.position.count }, (_, i) =>
    new T.Vector2().fromBufferAttribute(geometry.attributes.position, i),
  )
  const indices = geometry.index.array
  const quality = (a, b, c) => {
    const p = points[a],
      q = points[b],
      r = points[c]
    const area = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
    return area / (p.distanceToSquared(q) + q.distanceToSquared(r) + r.distanceToSquared(p))
  }
  for (let pass = 0; pass < 24; pass++) {
    const edges = new Map(),
      changed = new Set()
    for (let i = 0; i < indices.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = indices[i + j],
          b = indices[i + ((j + 1) % 3)],
          c = indices[i + ((j + 2) % 3)]
        const adjacent = edges.get(b * points.length + a)
        if (!adjacent) {
          edges.set(a * points.length + b, [i, c])
          continue
        }
        const [k, d] = adjacent
        if (changed.has(k)) continue
        const before = Math.min(quality(a, b, c), quality(b, a, d))
        const after = Math.min(quality(a, d, c), quality(b, c, d))
        if (after <= before + 1e-8) continue
        indices.set([a, d, c], i)
        indices.set([b, c, d], k)
        changed.add(k)
        changed.add(i)
        break
      }
    }
    if (!changed.size) break
  }
}
function face(parent, material, outline, [x, radius, value = 1], sign) {
  const points = Array.from({ length: 128 }, (_, i) => {
    const [, y, z] = outline(i / 128, x, radius)
    return new T.Vector2(y, z * sign)
  })
  const geometry = new T.ShapeGeometry(new T.Shape(points))
  refineCap(geometry)
  const position = geometry.attributes.position
  const color = new Float32Array(position.count * 3).fill(value)
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.applyMatrix4(new T.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, sign), V(sign, 0, 0)))
  geometry.translate(x, 0, 0)
  parent.add(new T.Mesh(geometry, material))
}
function plate(dst, m, outline, layers) {
  const path = new T.CatmullRomCurve3(
    outline.map(([y, z]) => V(0, y, z)),
    true,
  )
  const outlineAt = (u, x, r) => {
    const p = path.getPointAt(u)
    return [x, p.y * r, p.z * r]
  }
  surface(
    dst,
    m,
    128,
    layers.length - 1,
    (u, v) => {
      const [x, r, a = 1] = layers[Math.round(v * (layers.length - 1))]
      return [...outlineAt(u, x, r), a]
    },
    [4, 2],
  )
  face(dst, m, outlineAt, layers[0], -1)
  face(dst, m, outlineAt, layers.at(-1), 1)
  return outlineAt
}
export function instrument() {
  return [
    piece('spine_03', 'Sea glass six-string', (o) => {
      const g = group(o, [0.168, -0.216, 0.178], [0.366, 0, 0])
      const finish = solid(0x177777, 0.31, 0.23),
        edge = solid(0x073e44, 0.34, 0.34)
      const gold = fabric('brushed', 0xedb964),
        maple = fabric('twill', 0xc4864a),
        nickel = fabric('brushed', 0xc1c9c9)
      const ivory = solid(0xf9e0b3, 0.03, 0.35),
        black = fabric('hide', 0x211d24)
      const outline = plate(g, finish, body, [
        [-0.022, 0.91, 0.8],
        [-0.02, 0.965, 0.91],
        [-0.012, 1],
        [0.011, 1],
        [0.018, 0.973],
        [0.021, 0.91],
      ])
      trim(g, edge, (u) => outline(u, 0.011, 0.999), 0.0024, 144)
      trim(g, ivory, (u) => outline(u, 0.017, 0.979), 0.0022, 144)
      plate(g, ivory, pick, [
        [0.021, 0.969],
        [0.0225, 1],
        [0.024, 0.989],
      ])
      const neck = group(g, [0.008, 0, -0.125], [0, 0.071, 0])
      box(neck, maple, [0.029, 0.055, 0.57], [0, 0, -0.282], 0.012)
      box(neck, black, [0.009, 0.051, 0.572], [0.016, 0, -0.281], 0.003)
      for (let k = 0; k < 20; k++) {
        const z = -0.563 + 0.808 * (1 - 2 ** (-k / 12))
        box(neck, nickel, [0.0017, 0.053, 0.0014], [0.021, 0, z], 0.0006)
        if ([3, 5, 7, 9, 12, 15, 17].includes(k))
          for (const p of k === 12 ? [-0.009, 0.009] : [0])
            button(neck, ivory, [0.021, p, z - 0.012], 0.0033, 0.001, -PI / 2, 12)
      }
      const tip = group(neck, [0, 0, -0.566], [0.099, 0, 0])
      box(tip, maple, [0.027, 0.077, 0.136], [0.002, 0, -0.065], 0.011)
      box(tip, edge, [0.007, 0.074, 0.134], [0.016, 0, -0.065], 0.004)
      for (const s of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const z = -0.031 - j * 0.036
          button(tip, nickel, [0.002, s * 0.039, z], 0.0045, 0.027)
          oval(tip, gold, [0.009, 0.008, 0.012], [0.002, s * 0.058, z])
          button(tip, gold, [0.021, s * 0.023, z], 0.006, 0.014, -PI / 2, 12)
        }
      for (const z of [-0.087, -0.026, 0.036]) {
        box(g, black, [0.007, 0.076, 0.023], [0.025, 0, z], 0.003)
        box(g, gold, [0.005, 0.072, 0.019], [0.029, 0, z], 0.002)
        for (let j = 0; j < 6; j++)
          button(g, black, [0.032, (j - 2.5) * 0.0103, z], 0.0028, 0.001, -PI / 2, 10)
      }
      box(g, nickel, [0.016, 0.087, 0.024], [0.028, 0, 0.074], 0.004)
      for (let i = 0; i < 6; i++) {
        const pos = i - 2.5
        const at = [0.036, pos * 0.0101, 0.074]
        box(g, black, [0.004, 0.008, 0.017], at, 0.001)
        line(
          g,
          nickel,
          [
            at,
            [0.027, pos * 0.008, -0.127],
            [-0.011, pos * 0.0069, -0.689],
            [-0.014, i < 3 ? -0.023 : 0.023, -0.724 - 0.032 * (i % 3)],
          ],
          0.00056 + i * 0.00005,
          false,
          18,
          5,
        )
      }
      for (const [y, z] of [
        [-0.074, 0.063],
        [-0.083, 0.103],
        [-0.056, 0.143],
      ]) {
        button(g, black, [0.026, y, z], 0.014, 0.009, -PI / 2)
        button(g, gold, [0.035, y, z], 0.011, 0.011, -PI / 2)
        box(g, black, [0.0015, 0.004, 0.009], [0.041, y, z - 0.004])
      }
      for (const [y, z] of [
        [0.046, 0.032],
        [0.052, -0.103],
        [-0.057, 0.084],
        [-0.05, -0.075],
      ]) {
        button(g, nickel, [0.025, y, z], 0.0033, 0.003, -PI / 2, 9)
      }
      const hide = fabric('hide', 0x533426)
      const route = new T.CatmullRomCurve3([
        V(0.165, -0.064, 0.044),
        V(0.145, 0.009, -0.032),
        V(0.103, 0.125, -0.075),
        V(0.028, 0.181, -0.098),
        V(-0.043, 0.175, -0.097),
        V(-0.109, 0.116, -0.057),
        V(-0.135, 0.043, 0.024),
        V(-0.14, -0.056, 0.071),
        V(-0.098, -0.145, 0.155),
        V(-0.022, -0.213, 0.189),
        V(0.069, -0.261, 0.198),
        V(0.125, -0.298, 0.235),
        V(0.145, -0.288, 0.346),
        V(0.171, -0.288, 0.366),
      ])
      const strap = (u, v) => {
        const p = route.getPointAt(u)
        const lower = Math.max(0, Math.min(1, (u - 0.525) * 4))
        p.z += v * 0.041 * (1 - lower)
        p.y += v * 0.041 * lower
        p.x += v * 0.021 * (1 - u)
        return p.toArray()
      }
      surface(o, hide, 6, 58, (u, v) => strap(v, u - 0.5), [1, 6], false)
      for (const sign of [-1, 1])
        line(
          o,
          gold,
          Array.from({ length: 52 }, (_, i) => strap(i / 51, 0.447 * sign)),
          0.001,
        )
    }),
  ]
}
