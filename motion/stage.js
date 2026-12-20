import { take, h, curve, deg, V } from './core.js'
import { side, both, rz, Q, rot } from '../body/math.js'

export const stride = (g, from, down, hold, to, x, z, yaw = 13, rise = 0.07) => {
  const sx = 0.024 * g,
    sz = 0.154 * g,
    sy = 9 * g
  const mx = x * 0.55 + sx * 0.45,
    mz = (z + sz) * 0.5,
    my = (yaw + sy) * 0.5
  return [
    [from],
    [from + 3, sx, sz, sy, 0, 14],
    [(from + 3 + down) / 2, mx, mz, my, rise, 11],
    [down, x, z, yaw, 0, -6],
    [down + 4, x, z, yaw],
    [hold, x, z, yaw],
    [hold + 4, x, z, yaw, 0, 15],
    [(hold + 4 + to) / 2, mx, mz, my, rise * 0.86, 13],
    [to],
    [to + 3],
  ]
}
export const poseHand = (shape, x, y, z, options = {}) => h(shape, { x, y, z, ...options })
export function grip(shape, options = {}) {
  return h(shape, { shape: [0.431, 0.608, 0.612, 0.481, 0.375], spread: 0.6, ...options })
}

const sole = [
  [-0.054, -0.057],
  [-0.05282, -0.07515],
  [-0.04345, -0.08],
  [0.17015, -0.08],
  [0.179, -0.074],
  [0.18, -0.057],
  [0.17312, -0.03926],
  [0.168, -0.032],
  [0.15478, -0.02201],
  [0.01029, 0.04418],
  [0, 0.0455],
  [-0.01029, 0.04418],
  [-0.0392, 0.03218],
  [-0.04378, 0.02589],
  [-0.047, 0.016],
]
function center(b) {
  const mass = V()
  for (const [joint, w] of [
    ['pelvis', 0.224],
    ['spine_02', 0.192],
    ['spine_03', 0.08],
    ['head', 0.078],
  ])
    mass.addScaledVector(b.p[joint], w)
  for (const g of both)
    for (const [part, w] of [
      ['thigh', 0.058],
      ['calf', 0.074],
      ['foot', 0.031],
      ['upperarm', 0.018],
      ['lowerarm', 0.021],
      ['hand', 0.011],
    ])
      mass.addScaledVector(b.p[part + side(g)], w)
  return mass
}
export function tumble(spec, angles) {
  const [begin, end] = spec.air[0]
  const arc = curve(angles, 0, 0.68)
  const body = take(spec)
  const start = center(body.sample(begin)),
    stop = center(body.sample(end))
  function sample(f) {
    const b = body.sample(f)
    if (f <= begin || f >= end) return b
    const u = (f - begin) / (end - begin)
    const mass = center(b)
    const goal = start.clone().lerp(stop, u)
    goal.y += (4.905 * (f - begin) * (end - f)) / 3600
    const q = rz(arc(f)[0] * deg)
    b.transform(q, goal.sub(mass), mass)
    b.set('root', V(), Q())
    for (const [i, g] of both.entries()) {
      const id = 'foot' + side(g)
      const up = rot(b.r[id].clone().invert(), [0, 1, 0])
      const support = Math.min(...sole.map(([x, y]) => x * up.x + y * up.y))
      const step = b.shoes[i]
      step.p = b.p[id].clone()
      step.q = b.r[id].clone()
      step.lift = step.p.y + support
    }
    return b
  }
  return { ...body, sample, at: (s) => sample(s * 60) }
}
