import * as T from 'three'
export { T }
export const V = (...v) => new T.Vector3(...v),
  C = (v) => new T.Color(v),
  { PI, max } = Math,
  TAU = Math.PI * 2
export const group = (root, p = [0, 0, 0], r = null, name = '') => {
  const ob = new T.Group()
  ob.position.fromArray(p)
  if (r) ob.rotation.set(...r)
  if (name) ob.name = name
  if (root) root.add(ob)
  return ob
}
const forms = new Map(),
  materials = new Map()
const base = (key, factory) => {
  if (!forms.has(key)) {
    const geo = factory()
    geo.userData.shared = true
    geo.name = key
    forms.set(key, geo)
  }
  return forms.get(key)
}

function material(type, color) {
  const co = C(color),
    key = type + co.getHexString()
  if (!materials.has(key)) {
    const m = new T.MeshStandardMaterial({ color: co })
    m.name = type
    materials.set(key, m)
  }
  return materials.get(key)
}
export const set = (o, p, r) => {
  if (p) o.position.fromArray(p)
  if (r) o.rotation.set(...r)
  return o
}
export function raw(g, geo, c, p, r, type = 'steel', s = [1, 1, 1]) {
  const m = material(type, c)
  const ob = new T.Mesh(geo, m)
  set(ob, p, r)
  ob.scale.fromArray(s)
  ob.castShadow = ob.receiveShadow = type !== 'lit' && type !== 'flat'
  g.add(ob)
  return ob
}
export const orb = (g, c, d, p, r = null, type = 'steel', detail = 12) =>
  raw(
    g,
    base('oval' + detail, () => new T.SphereGeometry(0.5, detail, Math.max(6, detail >> 1))),
    c,
    p,
    r,
    type,
    d,
  )
export const cyl = (g, c, radius, len, p, angles = null, type = 'steel', n = 12, top = 1) =>
  raw(
    g,
    base('cyl' + n + '/' + top, () => new T.CylinderGeometry(top, 1, 1, n)),
    c,
    p,
    angles,
    type,
    [radius, len, radius],
  )
export const disk = (g, c, radius, len, p, type = 'steel', n = 16) =>
  cyl(g, c, radius, len, p, [PI / 2, 0, 0], type, n)
export function pipe(g, c, radius, a, b, type = 'steel', n = 8, top = 1) {
  let p = V(...a),
    q = V(...b),
    dir = q.clone().sub(p)
  const ob = cyl(g, c, radius, max(0.0001, dir.length()), p.lerp(q, 0.5).toArray(), null, type, n, top)
  ob.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
  return ob
}
export function ring(g, c, rad, tube, p, r = null, type = 'steel', steps = 36, ar = TAU) {
  const ratio = Math.round((tube / rad) * 1000) / 1000
  return raw(
    g,
    base('ring' + steps + '/' + ratio + '/' + ar, () => new T.TorusGeometry(1, ratio, 8, steps, ar)),
    c,
    p,
    r,
    type,
    [rad, rad, rad],
  )
}
export function hose(g, c, rad, points, type = 'rubber', n = 12) {
  let curve = new T.CatmullRomCurve3(points.map((a) => V(...a)))
  return raw(g, new T.TubeGeometry(curve, n, rad, 6, false), c, [0, 0, 0], null, type)
}
