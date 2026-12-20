import { clips } from '../motion/index.js'
import { wrist } from '../motion/solve.js'
import { take, deg, h, mix, clamp, gate, curve, sin, cos, PI } from '../motion/core.js'
import { pair, slots } from './layout.js'
export const height = 2.62
export const beat = 32
export const frames = beat * 72
export const duration = frames / 60

function duo(at, id) {
  const a = clips.findIndex((c) => c.id === id + 'A')
  const b = clips.findIndex((c) => c.id === id + 'B')
  return [at, [a, b], [beat * 3 - clips[a].hit]]
}
const settings = [
  [0, [0, 1, 2], [0, 103, 202], [8, 0, 12]],
  duo(12, 'LeftHanging'),
  [20, [4, 3, 5], [0, 107, 194], [-11, -20, 8]],
  duo(32, 'QuickDraw'),
  duo(40, 'Shockwave'),
  [48, [6, 7, 8], [0, 109, 191], [-14, -8, 46]],
  [60, [9, 10, 11], [0, 151, 64], [2, 6, -12]],
]
function observer(section, i, beg, end) {
  const { starts, yaws, ids } = section
  const f = end - beg
  if (f <= 0) return
  if (f < 15) return { sample: () => clips[ids[i]].sample(0) }
  const others = ids
    .map((id, j) => [starts[j] + clips[id].hit, j])
    .filter((e) => e[1] !== i)
    .sort((a, b) => a[0] - b[0])
  const first = others[0],
    last = others[1]
  const glance = curve([
    [0, first[1]],
    [(first[0] + last[0]) * 0.5 - 12, first[1]],
    [(first[0] + last[0]) * 0.5 + 15, last[1]],
    [section.length, last[1]],
  ])
  const phase = 1.24 * i + (ids[0] === 6 ? 40 * beat : section.start) * 0.016
  const side = i === 0 ? -1 : 1
  const which = ids[i]
  const rest = h('idle', { z: 0.273, y: -0.369, x: 0.042, curl: 7 })
  const elbow = h('hip', {
    x: 0.084,
    z: 0.216,
    y: -0.17,
    out: 1.13,
    shape: 'loose',
    turn: 35,
    forward: 0.051,
  })
  const loose = h('lead', { x: 0.12, z: 0.218, y: -0.306, turn: 18, curl: 4 })
  const ready = h('pocket', { x: 0.24, y: -0.12, turn: -21, z: 0.224, shape: 'easy' })
  const brace = h('low', { x: 0.205, y: -0.104, z: 0.142, out: 0.857, shape: 'easy' })
  const stands = [
    [elbow, loose],
    [rest, brace],
    [loose, elbow],
    [loose, rest],
    [elbow, rest],
    [brace, ready],
    [loose, rest],
    [ready, brace],
    [elbow, rest],
    [loose, elbow],
    [elbow, elbow],
    [loose, rest],
  ]
  const idle = stands[which].map((t) => wrist(0, ...t).slice(1))
  const weight = (t) =>
    gate(
      t,
      beg > 0 ? 0 : -42,
      beg > 0 ? Math.min(26, f * 0.39) : 0,
      end < section.length ? Math.max(f * 0.61, f - 26) : f,
      end < section.length ? f : f + 42,
    )
  return take({
    id: 'Stand',
    frames: f,
    body: [],
    hands: [],
    extra: {
      body(t, a) {
        const p = t + beg,
          w = weight(t),
          phaseTime = p / 31.4 + phase
        const sway = sin(phaseTime)
        const r = glance(p)[0]
        const turn = clamp((i - r) * 41, -51, 51)
        const aim = clamp(turn + yaws[i], -48, 48)
        let nod = 4 + 2.7 * sin(phaseTime * 1.37) + 1.9 * sin((p * PI) / 32 + phase)
        if (ids[0] === 0) nod += -11 * gate(p, 20, 44, 57, 80) + 14 * gate(p, 240, 282, 316, 346)
        if (ids[0] === 4) nod += 20 * gate(p, 161, 191, 221, 243)
        if (ids[0] === 6) nod += -12 * gate(p, 64, 91, 121, 141)
        if (ids[0] === 9) nod += 11 * gate(p, 241, 264, 289, 324)
        const gaze =
          1 -
          0.93 * gate(p, section.length - 61, section.length - 29, section.length + 60, section.length + 90)
        a.look += w * (aim * gaze + 4 * sway)
        a.turn += w * (0.36 * aim * gaze + 2 * sway)
        a.yaw += w * (0.138 * aim * gaze + 3 * cos(phaseTime))
        a.bow += w * (2 + 1.9 * sway)
        a.tilt += w * (1.9 * sway + 2 * side)
        a.nod += w * nod
        a.lean += w * (2.3 * side + 2 * sin(phaseTime + 1.6))
        a.height -= w * (0.014 + 0.007 * sin(phaseTime + 1.9))
        a.z += w * (0.043 * sway - 0.038 * side)
        a.x += w * (0.008 * cos(phaseTime) - 0.008)
        a.bank += w * (-2.7 * side + 1.73 * sway)
      },
      arm(g, t, b, q) {
        const u = (t + beg) / 33 + phase
        const w = weight(t)
        const style = idle[g > 0 ? 0 : 1]
        for (let k = 0; k < q.length; k++) q[k] = mix(q[k], style[k], w * (0.94 - 0.059 * cos(u)))
        q[0] += w * (0.006 + 0.021 * g * cos(u) + 0.007 * sin(u * 1.56))
        q[1] += w * (0.009 + 0.008 * g * sin(u * 2.5))
        q[2] += w * (0.013 + 0.009 * g * cos(u))
        q[3] += w * 8.4 * cos(u + g)
      },
    },
  })
}
export const sections = settings.map(([at, ids, starts, yaws], i) => {
  const start = at * beat,
    length = ((settings[i + 1]?.[0] ?? 72) - at) * beat
  const a = { start, length, ids, starts, yaws }
  if (ids.length === 3)
    a.rests = ids.map((id, j) => {
      const offset = starts[j]
      return [observer(a, j, 0, offset), observer(a, j, offset + clips[id].frames, length)]
    })
  if (ids.length === 2)
    a.breathe = ids.map((id, j) =>
      take({
        id: 'Breathe',
        frames: length,
        body: [],
        hands: [],
        extra: {
          body(t, b) {
            const d = starts[0],
              e = clips[id].frames + d
            const w = 1 - gate(t, -11, d, e, length + 9)
            b.nod += w * (4 + 6.5 * sin((t + j * 44) / 15))
            b.z += w * 0.023 * cos(t * 0.076 + j * PI)
            b.height -= w * 0.02
            b.bow += w * 4 * cos(t * 0.061 + 2 * j)
            b.lean += w * 7 * sin(t * 0.045 + j * PI)
          },
        },
      }),
    )
  return a
})
export function film(frame) {
  const f = clamp(frame, 0, frames - 0.0001)
  const section = sections.find((s) => f < s.start + s.length)
  const { ids, starts, yaws, rests, start, length } = section
  const t = f - start,
    labels = []
  const two = ids.length === 2
  const fade = gate(t, start === 0 ? -14 : 0, start === 0 ? 0 : 11, length - 12, length)
  if (two) {
    let time = t - starts[0]
    const actors = pair(ids, time)
    if (time < 0 || time > clips[ids[0]].frames)
      actors.forEach((a, i) => (a.pose = section.breathe[i].sample(t)))
    labels.push({ id: ids[0], slot: 0.5, alpha: fade })
    return { actors, labels }
  }
  const actors = ids.map((id, i) => {
    const clip = clips[id],
      u = t - starts[i],
      p = rests[i]
    const pose = u < 0 ? p[0].sample(t) : u > clip.frames ? p[1].sample(u - clip.frames) : clip.sample(u)
    const active = gate(u, -14, 15, clip.frames - 24, clip.frames + 6)
    labels.push({ id, slot: slots[i], alpha: fade * (0.54 + 0.46 * active) })
    return { id: clip.id, pose, yaw: yaws[i] * deg, z: (((1 - i) * height * 16) / 9) * 0.31 }
  })
  return { actors, labels }
}
