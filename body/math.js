import * as T from 'three'
export { T }
export const { sqrt, abs, min, max, cos, sin, acos, pow, PI } = Math,
  TAU = PI * 2,
  deg = PI / 180
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion()
export const X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1),
  I = Q(),
  D = V(0, -1, 0),
  O = V()
export const vec = (p) => (p.isVector3 ? p.clone() : V(...p)),
  unit = (a) => vec(a).normalize()
export const add = (a, b) => vec(a).add(vec(b)),
  sub = (a, b) => vec(a).sub(vec(b)),
  mul = (a, s) => vec(a).multiplyScalar(s),
  ma = (a, b, s) => vec(a).addScaledVector(vec(b), s)
export const cr = (a, b) => vec(a).cross(vec(b)),
  dot = (a, b) => vec(a).dot(vec(b))
export const imul = (q, r) => q.clone().multiply(r),
  inv = (q) => q.clone().invert(),
  align = (a, b) => Q().setFromUnitVectors(unit(a), unit(b))
export const rot = (q, p) => vec(p).applyQuaternion(q),
  tr = (p, q, a) => rot(q, a).add(vec(p))
export const rx = (x) => Q().setFromAxisAngle(X, x),
  ry = (x) => Q().setFromAxisAngle(Y, x),
  rz = (x) => Q().setFromAxisAngle(Z, x)
export const orientation = (pitch = 0, yaw = 0, bank = 0) =>
  Q().setFromEuler(new T.Euler(bank, -yaw, -pitch, 'YZX'))
export const bodyQ = (p = 0, y = 0, r = 0) => orientation(p * deg, y * deg, r * deg)
export const blend = (a, b, z) => a.clone().slerp(b, z)
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  mod = (x, m = 1) => ((x % m) + m) % m
export const reject = (v, u) => ma(v, u, -dot(v, u))
export function basis(x, y, z) {
  if (z == null) {
    x = unit(x)
    z = unit(cr(x, y))
    y = cr(z, x)
  }
  return Q()
    .setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
    .normalize()
}
export function handQ(tangent, normal) {
  const y = mul(unit(normal), -1),
    z = unit(cr(tangent, y))
  if (z.lengthSq() < 0.5) throw Error('Degenerate palm frame')
  return basis(cr(y, z), y, z)
}
export function link(a, b, side) {
  const y = unit(sub(a, b)),
    x = unit(cr(y, side))
  if (x.lengthSq() < 0.2) return align(D, mul(y, -1))
  return basis(x, y, cr(x, y))
}
export const side = (g) => (g > 0 ? '_r' : '_l'),
  both = [-1, 1]
export function hinge(a, b, l, m, lead) {
  const span = sub(b, a),
    d = span.length(),
    axis = unit(span)
  if (d < 1e-6) axis.copy(D)
  const v = clamp(d, abs(l - m) + 0.00002, l + m - 0.00009)
  const foot = ma(a, axis, v)
  const step = 0.5 * (v + (l * l - m * m) / v)
  const up = unit(reject(lead, axis))
  if (up.lengthSq() < 0.5) up.copy(unit(cr(axis, abs(axis.z) < 0.75 ? Z : X)))
  const joint = ma(ma(a, axis, step), up, sqrt(max(0, l * l - step * step)))
  return { elbow: joint, end: foot, error: abs(v - d), axis, plane: up }
}
