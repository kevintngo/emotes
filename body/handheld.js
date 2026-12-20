import {
  handleBase,
  handleRotation,
  hornCenter,
  hornAngle,
  cradle,
  tilt,
  phoneCenter,
  sensor,
} from './mounts.js'
import { TAU, PI, cos, sin } from './math.js'
import { piece, group, trim, surface, oval, box, powSign } from './tailor.js'
import { fabric, solid } from './surfaces.js'
const chrome = () => fabric('brushed', 0xbac6cf)
const rubber = () => solid(0x1e2733, 0.02, 0.67)
const gold = () => fabric('brushed', 0xdbaa60)
const paper = () => solid(0xfff0d1, 0.02, 0.46)
const lacquer = () => solid(0xad301f, 0.15, 0.31)

export function round(parent, m, path, n = 42) {
  surface(
    parent,
    m,
    n,
    path.length - 1,
    (u, v) => {
      const [y, r, light = 1] = path[Math.round(v * (path.length - 1))]
      return [r * cos(u * TAU), y, r * sin(u * TAU), light]
    },
    [3, 1],
  )
}

export function button(parent, m, p, r, h, orient = 0, n = 24) {
  const sub = group(parent, p, [0, 0, orient])
  const b = Math.min(h * 0.25, r * 0.16)
  round(
    sub,
    m,
    [
      [-h / 2, 0.0005],
      [-h / 2, r - b],
      [-h / 2 + b, r],
      [h / 2 - b, r],
      [h / 2, r - b],
      [h / 2, 0.0005],
    ],
    n,
  )
  return sub
}
function held(parent, flip = false) {
  const o = group(parent, handleBase.toArray())
  o.quaternion.copy(handleRotation)
  if (flip) o.rotation.set(PI / 2, 0, -0.24)
  return o
}

export function placard() {
  return [
    piece('hand_r', 'Judging paddle', (root) => {
      const a = held(root)
      const outer = solid(0x242e41, 0.27, 0.33)
      button(a, fabric('hide', 0x633e2f), [0, 0.005, 0], 0.0081, 0.15)
      for (const k of [-1, 1]) button(a, gold(), [0, 0.075 * k, 0], 0.008, 0.007)
      const top = group(a, [0, 0.073, 0], [0, 0, -0.21])
      button(top, chrome(), [0, 0.05, 0], 0.0092, 0.117)
      const board = group(top, [0, 0.172, 0])
      box(board, outer, [0.027, 0.217, 0.316], [0, 0, 0], 0.026)
      box(board, gold(), [0.028, 0.208, 0.303], [0, 0, 0], 0.016)
      for (const s of [-1, 1]) {
        const face = group(board, [s * 0.015, 0, 0], [0, s > 0 ? 0 : PI, 0])
        box(face, lacquer(), [0.006, 0.191, 0.284], [0, 0, 0], 0.015)
        for (const z of [-0.129, 0.129])
          for (const y of [-0.081, 0.081]) button(face, chrome(), [0.004, y, z], 0.0045, 0.002, -PI / 2, 10)
        const ink = paper()
        box(face, ink, [0.009, 0.142, 0.034], [0.004, 0, 0.064], 0.004)
        box(face, ink, [0.009, 0.023, 0.066], [0.004, -0.059, 0.063], 0.005)
        box(face, ink, [0.009, 0.027, 0.049], [0.004, 0.048, 0.078], 0.004, [-0.53, 0, 0])
        trim(
          face,
          ink,
          (t) => [0.005, 0.055 * powSign(sin(TAU * t), 0.67), -0.046 + 0.036 * powSign(cos(TAU * t), 0.67)],
          0.0165,
          60,
        )
      }
    }),
  ]
}

export function horn() {
  return [
    piece('hand_r', 'Rally horn', (root) => {
      const a = held(root)
      button(a, rubber(), [0, 0.033, 0], 0.0081, 0.206)
      box(a, lacquer(), [0.02, 0.01, 0.022], [0.002, -0.074, 0], 0.004)
      button(a, chrome(), [0, 0.08, 0], 0.0077, 0.012)
      const center = group(a, hornCenter.toArray())
      center.quaternion.copy(hornAngle)
      const body = group(center, [0, 0, 0], [0, 0, -PI / 2])
      body.scale.set(0.923, 1, 0.923)
      const red = lacquer(),
        ivory = solid(0xf1ece0, 0.05, 0.46),
        ring = rubber()
      round(body, red, [
        [-0.163, 0.0005],
        [-0.162, 0.032],
        [-0.152, 0.038],
        [-0.129, 0.04],
        [-0.103, 0.03],
        [-0.064, 0.031],
        [-0.05, 0.043],
        [-0.035, 0.046],
      ])
      button(body, ring, [0, -0.163, 0], 0.031, 0.008)
      for (let k = -3; k <= 3; k++)
        box(body, chrome(), [0.044 - 0.003 * Math.abs(k), 0.0013, 0.00165], [0, -0.168, 0.006 * k])
      round(
        body,
        ivory,
        [
          [-0.035, 0.042],
          [-0.02, 0.054],
          [0.003, 0.053],
          [0.044, 0.056],
          [0.086, 0.071],
          [0.134, 0.099],
          [0.154, 0.113],
          [0.16, 0.112],
          [0.159, 0.105],
          [0.084, 0.065, 0.79],
          [0.04, 0.048, 0.47],
          [-0.015, 0.036, 0.25],
        ],
        64,
      )
      for (const k of [-0.048, -0.033, -0.012])
        button(body, red, [0, k, 0], k === -0.048 ? 0.0455 : k === -0.033 ? 0.051 : 0.057, 0.011)
      round(
        body,
        red,
        [
          [0.131, 0.096],
          [0.137, 0.106],
          [0.157, 0.119],
          [0.165, 0.119],
          [0.17, 0.112],
          [0.167, 0.106],
          [0.159, 0.103],
          [0.149, 0.102],
        ],
        72,
      )
      round(
        body,
        ring,
        [
          [0.134, 0.104],
          [0.14, 0.111],
          [0.145, 0.112],
        ],
        72,
      )
      round(body, red, [
        [-0.019, 0.034],
        [0.03, 0.025],
        [0.075, 0.014],
        [0.086, 0.011],
        [0.087, 0.001],
      ])
      button(body, ring, [0, 0.086, 0], 0.01, 0.006)
      box(center, ring, [0.053, 0.031, 0.045], [0.002, -0.042, 0.002], 0.005)
      for (let i = 0; i < 11; i++) {
        const t = (TAU * i) / 11
        oval(body, ring, [0.003, 0.013, 0.003], [0.038 * cos(t), -0.131, 0.038 * sin(t)])
      }
    }),
  ]
}

export function handset() {
  return [
    piece('hand_r', 'Pocket camera', (o) => {
      const stick = held(o)
      button(stick, fabric('hide', 0x2b3843), [0, 0.008, 0], 0.0081, 0.155)
      button(stick, gold(), [0, 0.076, 0], 0.009, 0.011)
      button(stick, chrome(), [0, 0.106, 0], 0.0055, 0.069)
      const clamp = group(stick, cradle.toArray())
      clamp.quaternion.copy(tilt)
      box(clamp, rubber(), [0.027, 0.021, 0.046], [0.003, 0, 0], 0.006)
      button(clamp, gold(), [0, 0, 0], 0.007, 0.052, 0).rotation.x = PI / 2
      const p = group(clamp, phoneCenter.toArray())
      p.scale.set(1.13, 1, 1.08)
      const shell = fabric('hide', 0x266960)
      const metal = gold(),
        ink = rubber()
      box(p, shell, [0.173, 0.017, 0.093], [0, 0, 0], 0.009)
      box(p, metal, [0.163, 0.014, 0.084], [0, 0.002, 0], 0.007)
      box(p, ink, [0.157, 0.003, 0.078], [0, 0.009, 0], 0.007)
      box(p, solid(0x25364f, 0.39, 0.19), [0.149, 0.003, 0.071], [0, 0.01, 0], 0.005)
      button(p, ink, sensor.toArray(), 0.0038, 0.002)
      button(p, solid(0x5677a4, 0.48, 0.11), [sensor.x, sensor.y + 0.001, 0], 0.002, 0.001)
      box(p, ink, [0.053, 0.012, 0.054], [0.05, -0.009, -0.016], 0.007)
      for (const [x, z] of [
        [0.062, -0.027],
        [0.038, -0.026],
        [0.052, -0.005],
      ]) {
        button(p, metal, [x, -0.016, z], 0.011, 0.006)
        button(p, solid(0x0d1d2c, 0.36, 0.17), [x, -0.019, z], 0.0085, 0.005)
        oval(p, solid(0x9bbeca), [0.002, 0.001, 0.0025], [x + 0.002, -0.0215, z + 0.003])
      }
      button(p, paper(), [0.065, -0.01, 0.024], 0.006, 0.003)
      for (const x of [0.001, 0.026]) box(p, metal, [0.017, 0.005, 0.004], [x, 0, -0.046], 0.0015)
      box(p, metal, [0.036, 0.001, 0.004], [-0.022, -0.009, 0.002], 0.0003)
      box(p, metal, [0.005, 0.001, 0.023], [-0.007, -0.009, 0.002], 0.0003)
    }),
  ]
}

export const sticks = () =>
  [-1, 1].map((g) =>
    piece(g < 0 ? 'hand_l' : 'hand_r', 'Maple stick ' + (g < 0 ? 'L' : 'R'), (o) => {
      const mount = held(o, g < 0)
      const stick = group(mount, [0, 0.056, 0], [0, 0, 0])
      const maple = fabric('twill', 0xd49a56)
      button(mount, maple, [0, -0.014, 0], 0.0081, 0.145)
      round(
        stick,
        maple,
        [
          [-0.001, 0.0081],
          [0.152, 0.0073],
          [0.195, 0.0051],
          [0.203, 0.0046],
          [0.205, 0.001],
        ],
        20,
      )
      oval(stick, solid(0xfce3b1, 0.05, 0.45), [0.0076, 0.012, 0.0076], [0, 0.209, 0])
      for (const y of [0.006, 0.011, 0.176])
        button(stick, rubber(), [0, y, 0], y > 0.2 ? 0.0068 : 0.0078, 0.005)
      button(stick, lacquer(), [0, 0.03, 0], 0.008, 0.022)
    }),
  )
