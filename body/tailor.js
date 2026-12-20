import { T, V, TAU, sin, cos } from './math.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const powSign = (x, n) => Math.sign(x) * Math.pow(Math.abs(x), n)
export const mix = (a, b, t) => a + (b - a) * t
export const bell = (x, w) => Math.exp(-((x / w) ** 2))
export function group(parent, p = [0, 0, 0], r = [0, 0, 0]) {
  const o = new T.Group()
  o.position.set(...p)
  o.rotation.set(...r)
  if (parent) parent.add(o)
  return o
}
function add(parent, mat, geo, p = [0, 0, 0], r = [0, 0, 0]) {
  const o = new T.Mesh(geo, mat)
  if (!geo.attributes.color)
    geo.setAttribute(
      'color',
      new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3),
    )
  o.position.set(...p)
  o.rotation.set(...r)
  o.castShadow = o.receiveShadow = true
  parent.add(o)
  return o
}
export function surface(parent, mat, m, n, evalPoint, scale = [1, 1], loop = true, flip = false) {
  const xyz = [],
    uv = [],
    color = [],
    indices = []
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= m; i++) {
      const u = i / m,
        v = j / n,
        [x, y, z, val = 1, a = u * scale[0], b = v * scale[1]] = evalPoint(u, v)
      xyz.push(x, y, z)
      uv.push(a, b)
      color.push(val, val, val)
      if (i && j) {
        const d = (m + 1) * j + i,
          c = d - 1,
          b = d - m - 1,
          a = b - 1
        if (flip) indices.push(a, b, c, c, b, d)
        else indices.push(a, c, b, c, d, b)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  if (loop) {
    const norm = g.attributes.normal,
      v = V(),
      w = V()
    for (let j = 0; j <= n; j++) {
      const a = (m + 1) * j,
        b = a + m
      v.fromBufferAttribute(norm, a).add(w.fromBufferAttribute(norm, b)).normalize()
      norm.setXYZ(a, v.x, v.y, v.z)
      norm.setXYZ(b, v.x, v.y, v.z)
    }
  }
  return add(parent, mat, g)
}
export function oval(parent, mat, radii, p, r, steps = 20) {
  const g = new T.SphereGeometry(1, steps, Math.max(7, Math.floor(steps * 0.65)))
  g.scale(...radii)
  return add(parent, mat, g, p, r)
}
export function box(parent, mat, size, p, round = 0.001, r) {
  const radius = Math.min(round, 0.46 * Math.min(...size))
  return add(parent, mat, new RoundedBoxGeometry(...size, 2, radius), p, r)
}
export function line(parent, mat, points, r, closed = false, detail, radial = 8) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => V(p[0], p[1], p[2])),
    closed,
  )
  const g = new T.TubeGeometry(curve, detail ?? Math.max(8, points.length * 2), r, radial, closed)
  return add(parent, mat, g)
}
export function trim(parent, mat, func, r, count = 72) {
  return line(
    parent,
    mat,
    Array.from({ length: count }, (_, i) => func(i / count)),
    r,
    true,
    count * 2,
  )
}
export function stitch(parent, mat, func, count, size, width = 0.51) {
  for (let i = 0; i < count; i++) {
    const a = func((i + 0.1) / count),
      b = func((i + 0.1 + width) / count)
    const ax = V(...a.slice(0, 3)),
      bx = V(...b.slice(0, 3))
    const along = bx.clone().sub(ax)
    const m = oval(
      parent,
      mat,
      [size, size, along.length() * 0.5 + size * 0.3],
      ax.lerp(bx, 0.5).toArray(),
      undefined,
      8,
    )
    m.quaternion.setFromUnitVectors(V(0, 0, 1), along.normalize())
  }
}
export function buckle(parent, mat, point, w, h, t) {
  const a = w / 2 - t,
    b = h / 2 - t,
    r = Math.min(0.005, w * 0.165, h * 0.165)
  const curve = []
  for (const [k, x, y] of [
    [0, 1, 1],
    [1, -1, 1],
    [2, -1, -1],
    [3, 1, -1],
  ]) {
    for (let i = 0; i <= 5; i++) {
      const ang = ((k + i / 5) * TAU) / 4
      curve.push([0, (b - r) * y + r * sin(ang), (a - r) * x + r * cos(ang)])
    }
  }
  const sub = group(parent, point)
  line(sub, mat, curve, t, true, 60, 10)
  box(sub, mat, [t * 1.6, t * 1.68, w * 0.72], [t * 0.93, 0, w * 0.19], 0.75 * t)
  return sub
}
export function piece(bone, title, make) {
  const root = group()
  make(root)
  root.updateMatrixWorld(true)
  const parts = new Map()
  root.traverse((o) => {
    if (!o.isMesh) return
    if (!parts.has(o.material)) parts.set(o.material, [])
    const geo = o.geometry
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, v) => v))
    geo.applyMatrix4(o.matrixWorld)
    parts.get(o.material).push(geo)
  })
  const object = group()
  object.name = title
  for (const [mat, list] of parts) {
    const geometry = list.length === 1 ? list[0] : mergeGeometries(list)
    const mesh = add(object, mat, geometry)
    mesh.name = title + ' ' + mat.name
  }
  return { bone, object }
}
