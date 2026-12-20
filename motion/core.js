import { clamp, min, mix, both, handQ, V, sin, cos, PI, deg, rot, bodyQ } from '../body/math.js'
import { hand } from './poses.js'
import { shoe, pose, wrist, arm, smooth } from './solve.js'
export { hand as h, smooth, handQ, V, sin, cos, PI, deg, rot, bodyQ, mix, clamp, shoe }
export const gate = (t, a, b, c, d) => smooth((t - a) / (b - a)) * smooth((d - t) / (d - c))
export const hump = (t, a, b) => Math.sin(clamp((t - a) / (b - a)) * PI) ** 2
export const face = (g, d, n) => handQ([d[0], d[1], g * d[2]], [n[0], n[1], g * n[2]])
export const fixed = (b, g, d, n, weight = 1) => ({ frame: b.chest.clone().multiply(face(g, d, n)), weight })
export const restFoot = (g) => [0.024 * g, 0.154 * g, 9 * g]
export const fps = 60

export function curve(rows, flow = 0.24, soft = 0.7) {
  const last = rows.length - 1,
    dim = rows[0].length
  const tangents = rows.map((key, i) => {
    if (key.length !== dim || !key.every(Number.isFinite) || (i > 0 && key[0] <= rows[i - 1][0]))
      throw Error('Invalid key ' + key + ' after ' + rows[i - 1])
    if (!i || i === last) return key.map(() => 0)
    const prev = rows[i - 1],
      next = rows[i + 1],
      h = key[0] - prev[0],
      k = next[0] - key[0]
    return key.map((x, j) => {
      let left = (x - prev[j]) / h,
        right = (next[j] - x) / k
      if (left * right > 0) return (2 * left * right) / (left + right)
      let p = min(Math.abs(left), Math.abs(right))
      return flow * clamp((k * left + h * right) / (k + h), -p, p)
    })
  })
  function add(t, result, s) {
    let i = 0
    while (i < last - 1 && rows[i + 1][0] < t) i++
    let a = rows[i],
      b = rows[i + 1],
      h = b[0] - a[0],
      u = clamp((t - a[0]) / h)
    let v = u * u * (3 - 2 * u),
      w = h * u * (1 - u)
    for (let j = 1; j < dim; j++)
      result[j - 1] += s * (mix(a[j], b[j], v) + w * ((1 - u) * tangents[i][j] - u * tangents[i + 1][j]))
  }
  return (t) => {
    if (t <= rows[0][0]) return rows[0].slice(1)
    if (t >= rows[last][0]) return rows[last].slice(1)
    const out = Array(dim - 1).fill(0)
    if (!soft) add(t, out, 1)
    else {
      const span = min(soft, (t - rows[0][0]) * 0.48, (rows[last][0] - t) * 0.48)
      add(t, out, 0.375)
      add(t - span, out, 0.25)
      add(t + span, out, 0.25)
      add(t - span * 2, out, 0.0625)
      add(t + span * 2, out, 0.0625)
    }
    return out
  }
}

export function steps(g, rows = []) {
  const base = restFoot(g)
  if (!rows.length) return () => shoe(...base)
  const record = [
    [0, ...base, 0, 0],
    ...rows.map(([t, x = base[0], z = base[1], yaw = base[2], lift = 0, pitch = 0]) => [
      t,
      x,
      z,
      yaw,
      lift,
      pitch,
    ]),
  ]
  const read = curve(record, 0, 0)
  return (t) => shoe(...read(t))
}

const neutral = [0.824, 0, -0.027, 2, 0, 0, 0, 0, 0, 0, 3, 0, 6]
function torsoRow(key) {
  const [
    t,
    y,
    z,
    x,
    bow,
    yaw,
    tilt,
    nod,
    look,
    lean = tilt * 0.62,
    turn = yaw * 0.47,
    pitch = bow * 0.54 + 2,
    roll = tilt * 0.28,
    flare = 6,
  ] = key
  return [t, y, z, x, bow, yaw, tilt, nod, look, lean, turn, pitch, roll, flare]
}
export function take(spec) {
  const { id, frames, label, cue, hit, body, hands, feet, extra = {}, air = [], yaw = 0 } = spec
  const torso = curve([[0, ...neutral], ...body.map(torsoRow), [frames, ...neutral]], 0.21, 0.86)
  const targets = both.map((g) => steps(g, feet?.(g)))
  const arms = both.map((g) => {
    const keys = typeof hands === 'function' ? hands(g) : hands.map(([t, r, l = r]) => [t, g === 1 ? r : l])
    return curve(
      [[0, 'idle'], ...keys, [frames, 'idle']].map(([t, k]) => wrist(t, ...hand(k))),
      0.27,
      1.01,
    )
  })
  function sample(f) {
    const t = clamp(f, 0, frames)
    const value = torso(t)
    const [height, z, x, , , , , , , yaw, pitch, bank, flare] = value
    const settle = gate(t, 0, 12, frames - 16, frames)
    const chest = torso(t + 1.35 * settle)
    const eyes = torso(t + 3.4 * settle)
    const a = {
      height,
      z,
      x,
      bow: chest[3],
      turn: chest[4],
      tilt: chest[5],
      nod: eyes[6],
      look: eyes[7],
      lean: eyes[8],
      yaw,
      pitch,
      bank,
      flare,
    }
    if (extra.body) extra.body(t, a)
    const result = pose({
      hips: [a.x, a.height, a.z],
      base: [a.pitch, a.yaw, a.bank],
      chest: [a.bow, a.turn, a.tilt],
      head: [a.nod, a.look, a.lean],
      flare: a.flare,
      legs: (g) => {
        const target = targets[g > 0 ? 1 : 0](t)
        return extra.shoe?.(g, t, target, a) ?? target
      },
    })
    for (const [i, g] of both.entries()) {
      const plan = arms[i]
      let q = plan(t)
      const drag = plan(t - 1.66 * settle)
      for (let j = 11; j < q.length; j++) q[j] = mix(q[j], drag[j], 0.56)
      const details = extra.arm?.(g, t, result, q) ?? {}
      arm(result, g, q, details)
    }
    if (extra.finish) extra.finish(t, result)
    return result
  }
  return {
    id,
    label,
    cue,
    frames,
    duration: frames / fps,
    hit,
    space: 'in-place',
    cycle: false,
    air,
    yaw,
    sample,
    at: (seconds) => sample(seconds * fps),
  }
}
