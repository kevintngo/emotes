import {
  V,
  I,
  O,
  sub,
  mul,
  unit,
  vec,
  ma,
  dot,
  cr,
  tr,
  rot,
  rx,
  ry,
  rz,
  side,
  both,
  bodyQ,
  imul,
  align,
  inv,
  blend,
  link,
  hinge,
  clamp,
  sin,
  cos,
  max,
  acos,
  reject,
} from './math.js'
import { solveDigits, digits } from './digits.js'
export const thigh = 0.393,
  shin = 0.38,
  bicep = 0.282,
  forearm = 0.246,
  collar = 0.153,
  sole = 0.08,
  toe = 0.154
export const tree = {
  root: null,
  pelvis: 'root',
  spine_01: 'pelvis',
  spine_02: 'spine_01',
  spine_03: 'spine_02',
  neck_01: 'spine_03',
  head: 'neck_01',
}
for (const g of both) {
  const s = side(g)
  for (const [src, chain] of [
    ['spine_03', ['clavicle', 'upperarm', 'lowerarm', 'hand']],
    ['pelvis', ['thigh', 'calf', 'foot', 'ball']],
  ]) {
    let p = src
    for (const k of chain) {
      tree[k + s] = p
      p = k + s
    }
  }
  for (const f of digits) {
    let p = 'hand' + s
    for (let j = 1; j <= 3; j++) {
      const k = f + '_0' + j + s
      tree[k] = p
      p = k
    }
  }
}
export const joints = Object.keys(tree)
const angles = (a) => (a?.isQuaternion ? a : bodyQ(...(a ?? [0])))
export class Body {
  constructor(scale = 1) {
    this.scale = scale
    this.p = {}
    this.r = {}
    this.err = {}
    this.mark = {}
  }
  set(k, p, r) {
    this.p[k] = vec(p)
    this.r[k] = r.clone()
    return this
  }
  local(key, d) {
    return tr(this.p[key], this.r[key], mul(d, this.scale))
  }
  bone(key, parent, offset, r) {
    return this.set(key, this.local(parent, offset), r)
  }
  torso(h, base = [0], chest = base, head = chest, opt = {}) {
    this.h = vec(h)
    const q0 = angles(base),
      q2 = angles(chest),
      q3 = angles(head)
    this.base = q0
    this.chest = q2
    this.look = q3
    this.set('root', opt.root ?? V(h.x ?? h[0], 0, h.z ?? h[2]), angles(opt.rootQ ?? [0, base[1] || 0]))
    this.set('pelvis', h, q0)
    this.bone('spine_01', 'pelvis', [0, 0.094, 0], blend(q0, q2, 0.39))
    this.bone('spine_02', 'spine_01', [0, 0.105, 0], blend(q0, q2, 0.78))
    this.bone('spine_03', 'spine_02', [0, 0.116, 0], q2)
    this.bone('neck_01', 'spine_03', [0.001, 0.163, 0], blend(q2, q3, 0.46))
    this.bone('head', 'neck_01', [0.012, 0.062, 0], q3)
    for (const g of both) {
      const s = side(g)
      this.bone('clavicle' + s, 'spine_03', [-0.006, 0.099, 0.029 * g], q2)
      this.bone('thigh' + s, 'pelvis', [0, -0.012, 0.081 * g], q0)
    }
    return this
  }
  leg(g, goal, pole = null) {
    const s = side(g),
      start = this.p['thigh' + s]
    const axis = pole ? vec(pole) : rot(this.base, V(1, -0.11, 0.14 * g))
    const {
      elbow: knee,
      end: foot,
      error,
      plane,
    } = hinge(start, goal.p, thigh * this.scale, shin * this.scale, axis)
    const z = unit(cr(plane, sub(start, foot)))
    this.set('thigh' + s, start, link(start, knee, z))
    this.set('calf' + s, knee, link(knee, foot, z))
    this.set('foot' + s, foot, goal.q)
    this.bone('ball' + s, 'foot' + s, [0.107, -0.046, 0], imul(goal.q, rz(goal.bend ?? 0)))
    this.mark['heel' + s] = this.local('foot' + s, [-0.036, -0.08, 0])
    this.mark['toe' + s] = this.local('ball' + s, [0.063, -0.034, 0])
    this.err['foot' + s] = error
    return this
  }
  arm(g, target, pole = null, opt = {}) {
    const s = side(g),
      C = this.p['clavicle' + s],
      S = this.scale
    const v = sub(target, C),
      d = v.length(),
      f = unit(v)
    const armReach = S * (bicep + forearm - 0.0015),
      L = collar * S
    const toward = rot(inv(this.chest), f)
    const shrug = opt.shrug ?? 0
    const desired = unit(
      rot(
        this.chest,
        V((opt.forward ?? 0.12 * toward.x) - 0.059, 0.069 + shrug + max(0, toward.y) * 0.16, g),
      ),
    )
    let a = acos(clamp(dot(desired, f), -1, 1))
    const limit = acos(clamp((d * d + L * L - armReach * armReach) / (2 * d * L), -1, 1))
    const soft = 0.23,
      delta = a - limit
    if (delta > -soft) {
      const angular = delta >= soft ? delta : (delta + soft) ** 2 / (4 * soft)
      a = max(0, a - angular)
      const tangent = unit(reject(desired, f))
      desired.copy(ma(mul(f, cos(a)), tangent, sin(a)))
    }
    const shoulder = ma(C, desired, L)
    const collarQ = align(rot(this.chest, V(0, 0, g)), desired).multiply(this.chest)
    const lead = pole ? vec(pole) : rot(this.chest, V(-0.84, -0.84, g * 0.49))
    const { elbow, end: wrist, error, plane } = hinge(shoulder, target, bicep * S, forearm * S, lead)
    let z = unit(cr(sub(shoulder, wrist), plane))
    this.set('clavicle' + s, C, collarQ)
    this.set('upperarm' + s, shoulder, link(shoulder, elbow, z))
    this.set('lowerarm' + s, elbow, link(elbow, wrist, z))
    this.set('hand' + s, wrist, I)
    this.err['hand' + s] = error
    return this
  }
  transform(q, translation = O, pivot = O) {
    const pos = (p) => ma(tr(translation, q, sub(p, pivot)), pivot, 1)
    for (const v of [this.p, this.mark]) for (const k in v) v[k] = pos(v[k])
    for (const k in this.r) this.r[k].premultiply(q)
    this.h = this.p.pelvis
    this.chest = this.r.spine_03
    this.look = this.r.head
    this.base = this.r.pelvis
    return this
  }
}
export function bindPose(S = 1) {
  const b = new Body(S)
  b.torso(V(0, (0.012 + thigh + shin + sole) * S, 0))
  for (const g of both) {
    const s = side(g)
    b.bone('upperarm' + s, 'clavicle' + s, V(0, 0, g * collar), rx((-g * Math.PI) / 2))
    b.bone('lowerarm' + s, 'upperarm' + s, V(0, -bicep, 0), rx((-g * Math.PI) / 2))
    b.bone('hand' + s, 'lowerarm' + s, V(0, -forearm, 0), ry((-g * Math.PI) / 2))
    solveDigits(b, g, { shape: 'flat' })
    b.bone('calf' + s, 'thigh' + s, V(0, -thigh, 0), I)
    b.bone('foot' + s, 'calf' + s, V(0, -shin, 0), I)
    b.bone('ball' + s, 'foot' + s, V(0.107, -0.046, 0), I)
  }
  return b
}
