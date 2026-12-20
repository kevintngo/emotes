import { Body, thigh, shin } from '../body/rig.js'
import { solveDigits, fingers } from '../body/digits.js'
import {
  V,
  I,
  O,
  deg,
  cos,
  sin,
  max,
  min,
  mix,
  clamp,
  mod,
  add,
  rot,
  rx,
  ry,
  rz,
  side,
  both,
  handQ,
  bodyQ,
} from '../body/math.js'

export const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

const softMin = (a, b, s = 0.013) => min(a, b) - Math.max(0, s - Math.abs(a - b)) ** 2 / (4 * s)
const rim = [
  [-0.04345, -0.08],
  [0.17015, -0.08],
  [0.173, -0.077],
  [0.179, -0.074],
  [0.18, -0.057],
  [-0.051, -0.077],
  [-0.053, -0.074],
  [-0.054, -0.065],
]
export function shoe(x, z, yaw, lift = 0, pitch = 0) {
  const q = bodyQ(pitch, yaw),
    a = pitch * deg,
    sy = sin(a),
    cy = cos(a)
  let clearance = 0
  for (const [f, h] of rim) clearance = max(clearance, sy * f - cy * h)
  const d = (pitch > 0 ? 0.17015 : -0.04345) * (1 - cy) + 0.08 * sy
  const p = V(x + d * cos(yaw * deg), max(0, lift) + clearance, z + d * sin(yaw * deg))
  return { p, q, x, z, pitch, lift, yaw }
}
export function pose({ hips, base, chest, head, legs, flare = 6 }) {
  const b = new Body(),
    y = hips[1],
    hipQ = bodyQ(...base)
  let height = y
  const legTargets = []
  for (const s of both) {
    const off = rot(hipQ, V(0, -0.012, 0.081 * s))
    const step = legs(s)
    legTargets.push(step)
    const x = step.p.x - hips[0] - off.x,
      z = step.p.z - hips[2] - off.z
    const limit = step.p.y - off.y + Math.sqrt(max(0.01, (thigh + shin - 0.009) ** 2 - x * x - z * z))
    height = softMin(height, limit)
  }
  b.torso([hips[0], height, hips[2]], base, chest, head, { root: O, rootQ: I })
  b.shoes = legTargets
  b.shortening = y - height
  for (const [i, s] of both.entries()) {
    const goal = legTargets[i],
      bend = typeof flare === 'number' ? s * flare : flare(s)
    const kneeYaw = base[1] + 0.56 * (mod(goal.yaw - base[1] + 180, 360) - 180) + bend
    b.leg(s, goal, rot(bodyQ(0, kneeYaw), V(1, -0.05, 0)))
  }
  return b
}

export const wrist = (
  time,
  x,
  y,
  z,
  turn = 0,
  curl = 0,
  shape = 'easy',
  out = 0.48,
  up = 0.0,
  front = 0.12,
  spread = 0.85,
  tilt = 0,
  clap = 0,
) => [time, x, y, z, turn, curl, out, up, front, spread, tilt, clap, ...fingers(shape)]
export function arm(b, g, row, swing = {}) {
  const [x, y, z, twist, flex, away, shrug, forward, spread, tilt, clap, ...shape] = row
  const nearHip = smooth((-0.122 - y) / 0.128) * smooth((0.393 - z) / 0.152) * smooth((0.287 - x) / 0.13)
  const high = smooth((y - 0.064) / 0.16)
  const rise = smooth((y - 0.205) / 0.22)
  const near = smooth((0.418 - z) / 0.205) * smooth((0.398 - x) / 0.194)
  const chest =
    smooth((y + 0.175) / 0.15) *
    smooth((0.135 - y) / 0.14) *
    smooth((0.222 - z) / 0.156) *
    smooth((0.332 - x) / 0.119)
  const reach = near * high * (0.063 + 0.014 * rise) + 0.029 * chest
  const target = V(
    x + reach + (swing.x || 0),
    y + (swing.y || 0),
    g * (z + 0.041 * rise * near + 0.035 * nearHip + (swing.z || 0)),
  )
  const k = side(g),
    ch = b.chest
  const close = smooth((0.354 - x) / 0.195) * smooth((0.225 - z) / 0.155) * smooth((y + 0.196) / 0.19)
  const overhead = smooth((y - 0.132) / 0.243)
  const pole = rot(
    ch,
    V(
      mix((swing.back ?? -0.79) + 0.923 * close, 0.56, overhead),
      mix(swing.down ?? -0.95, -0.58, overhead),
      g * mix(away + (swing.out || 0), 1.59, overhead),
    ),
  )
  const origin = b.p.spine_03
  const goal = add(origin, rot(ch, target))
  if (swing.target) goal.lerp(swing.target, swing.strength ?? 1)
  const info = { shape: shape.map((x) => clamp(x)), spread, oppose: -0.29 * clap, lateral: swing.lateral }
  if (swing.pole) pole.lerp(swing.pole, swing.influence ?? swing.strength ?? 1)
  b.arm(g, goal, pole, {
    shrug: softMin(shrug + (swing.shrug || 0) - 0.21 * rise, 0.174, 0.095),
    forward: forward + 0.09 * rise,
  })
  const below = b.r['lowerarm' + k]
  const wrist = handQ([0, -1, 0], [0, 0, -g])
  const q = below
    .clone()
    .multiply(wrist)
    .multiply(rx(-deg * g * (twist + (swing.turn || 0))))
    .multiply(rz(-deg * (flex + (swing.curl || 0))))
    .multiply(ry(deg * g * tilt))
  if (clap > 0)
    q.slerp(ch.clone().multiply(handQ([0.647, 0.76, -0.0958 * g], [-0.062, -0.072, -g])), clamp(clap))
  if (swing.frame) q.slerp(swing.frame, swing.weight ?? 1)
  if (swing.adjust) swing.adjust(q, b, g)
  b.r['hand' + k] = q.normalize()
  b.mark['palm' + k] = b.local('hand' + k, [0.048, -0.017, 0])
  solveDigits(b, g, { ...info, ...swing.digits })
}
