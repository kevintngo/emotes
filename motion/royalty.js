import { X, Y, rot, align, handQ, ry } from '../body/math.js'
import { cameraFrame, lens, viewAxis } from '../body/mounts.js'
import { take, h, gate, fixed, sin, cos, PI } from './core.js'
import { stride, poseHand as hand, grip } from './stage.js'

const salute = hand('show', 0.183, 0.247, 0.405, { shape: 'flat', spread: 0.73, turn: -19 })
const poise = hand('hip', 0.116, -0.136, 0.205, { shape: 'easy', turn: 37, out: 1.12, curl: 23 })
const pat = h('heart', { z: 0.028, x: 0.199, spread: 0.74, shape: 'easy' })
export const royalWave = take({
  id: 'RoyalWave',
  label: 'Royal Wave',
  cue: 'Straighten an invisible sash, lift your chin and greet the balcony.',
  frames: 190,
  hit: 82,
  yaw: 9,
  body: [
    [10, 0.797, 0.021, -0.051, 14, 7, 7, 22, -4, 6],
    [24, 0.811, 0.058, -0.011, 1, 13, 3, 3, -2, -7],
    [34, 0.84, 0.048, -0.013, -10, 12, 0, -21, -1, -4],
    [40, 0.819, 0.029, -0.032, -5, 6, -3, -7, -6, -7],
    [56, 0.81, -0.05, -0.031, -9, -12, -9, -9, -3, -16],
    [71, 0.828, -0.095, -0.011, -10, -19, -3, -15, -18, -10],
    [85, 0.815, -0.097, -0.026, -6, -19, 1, -6, -25, 4],
    [96, 0.82, -0.098, -0.017, -9, -16, -5, -13, -23, -7],
    [116, 0.826, -0.091, -0.022, -11, -5, -4, -14, 9, -9],
    [130, 0.812, -0.097, -0.028, -6, -3, 0, 0, 17, 4],
    [140, 0.815, -0.082, -0.02, -8, 8, 1, -9, 23, 5],
    [151, 0.779, -0.05, -0.053, 9, 14, -3, 24, 21, 2],
    [164, 0.822, -0.008, -0.01, -11, 5, -6, -16, -2, -11],
    [177, 0.804, 0.019, -0.046, 6, 1, 2, 11, 0, 5],
  ],
  hands: [
    [11, 'low', 'low'],
    [23, h('chest', { shape: 'pinch' }), h('fist', { x: 0.21, shape: 'pinch', z: 0.14, y: -0.046 })],
    [34, h('flick', { turn: 49 }), h('flick', { turn: 32 })],
    [43, 'sweep', poise],
    [56, h(salute, { y: 0.16, z: 0.376 }), poise],
    [64, salute, poise],
    [84, h(salute, { z: 0.428, y: 0.237 }), poise],
    [107, h(salute, { y: 0.251 }), poise],
    [129, h(salute, { z: 0.418 }), poise],
    [138, h(salute, { x: 0.232, z: 0.322, y: 0.233 }), poise],
    [152, pat, poise],
    [164, h(pat, { x: 0.205 }), poise],
    [175, 'offer', 'lowSide'],
    [184, 'fall', 'fall'],
  ],
  feet: (g) => (g < 0 ? [] : stride(g, 30, 54, 140, 169, 0.177, 0.078, 12, 0.079)),
  extra: {
    arm(g, t, b, q) {
      if (g < 0) return
      const w = gate(t, 44, 62, 129, 147),
        s = sin(((t - 64) * PI) / 13.5)
      q[2] += 0.045 * w * s
      q[1] += 0.012 * w * cos(((t - 64) * PI) / 6.75)
      return fixed(b, g, [0.017, 0.984, 0.72 * s], [1, 0.03, 0.4 * cos(((t - 62) * PI) / 13.5)], w * 0.96)
    },
  },
})
const lookAtPhone = (b, t) => {
  const eye = b.local('head', [0.067, 0.084, 0])
  const look = eye.sub(b.p.hand_r)
  const d = lens.dot(viewAxis)
  const focus = Math.sqrt(Math.max(0.0001, look.lengthSq() - lens.lengthSq() + d * d)) - d
  const upright = handQ(Y, look.clone().negate()).multiply(ry(0.063 * sin((t - 47) * 0.074)))
  const aim = upright.multiply(cameraFrame.clone().invert())
  const ray = rot(aim, lens.clone().addScaledVector(viewAxis, focus))
  return aim.premultiply(align(ray, look))
}
const phone = grip('handle', { x: 0.375, y: 0.127, z: 0.199, turn: 21, up: 0.124 })
const post = hand('sign', 0.2, 0.19, 0.164, { shape: 'two', spread: 2.96, turn: -17 })
export const photoOp = take({
  id: 'PhotoOp',
  label: 'Photo Op',
  cue: 'Check the screen, find the angle, flash a peace sign and inspect the shot.',
  frames: 195,
  hit: 91,
  yaw: -12,
  body: [
    [9, 0.794, 0.03, -0.058, 12, 11, 6, 24, 16, 11],
    [20, 0.782, 0.067, -0.078, 18, 18, 3, 38, 24, -8],
    [32, 0.806, 0.087, -0.056, 12, 14, -3, 34, 13, -14],
    [42, 0.789, 0.073, -0.087, 18, 6, 2, 38, 13, 2],
    [55, 0.81, -0.014, -0.066, 6, 0, 6, 8, 7, 11],
    [70, 0.792, -0.104, -0.044, -3, 2, 5, -7, 17, -11],
    [80, 0.759, -0.121, -0.08, 1, -17, -5, -8, 3, -18],
    [90, 0.814, -0.103, 0.017, -6, -25, -9, -11, 2, -23],
    [99, 0.807, -0.102, 0.014, -4, -24, -8, -8, 3, -22],
    [111, 0.807, -0.109, -0.024, -8, -12, -1, -16, 13, 12],
    [122, 0.8, -0.102, -0.011, -6, -14, -3, -13, 11, 14],
    [132, 0.776, -0.068, -0.069, 5, -4, 8, 7, 16, 17],
    [144, 0.793, 0.039, -0.067, 15, 6, 6, 34, 11, 14],
    [153, 0.792, 0.056, -0.06, 15, 8, 4, 38, 9, -3],
    [165, 0.814, 0.056, -0.047, -5, 9, 2, -6, 10, -7],
    [178, 0.8, 0.029, -0.054, 10, 8, 2, 22, 7, 7],
  ],
  hands: [
    [9, grip('lead', { z: 0.32 }), 'lead'],
    [21, h(phone, { x: 0.348, y: -0.061, z: 0.131 }), 'hip'],
    [33, h(phone, { y: -0.052, z: 0.129 }), 'fist'],
    [42, h(phone, { y: -0.049, z: 0.127 }), 'ear'],
    [55, phone, 'ear'],
    [70, h(phone, { x: 0.453, y: 0.1, z: 0.28 }), 'hip'],
    [78, h(phone, { x: 0.457, y: 0.088, z: 0.292 }), 'fist'],
    [89, h(phone, { x: 0.489, y: 0.122, z: 0.286 }), post],
    [99, h(phone, { x: 0.491, y: 0.128, z: 0.271 }), post],
    [111, h(phone, { x: 0.456, y: 0.185, z: 0.287 }), h(post, { z: 0.153, x: 0.144, y: 0.21 })],
    [123, h(phone, { x: 0.46, y: 0.17, z: 0.285 }), h(post, { z: 0.146, x: 0.143 })],
    [135, h(phone, { y: 0.045, z: 0.156 }), 'open'],
    [146, h(phone, { y: -0.049, z: 0.128 }), 'hip'],
    [156, h(phone, { y: -0.037, z: 0.137 }), 'hip'],
    [165, h(phone, { x: 0.36, y: -0.015, z: 0.171 }), 'pump'],
    [177, grip('handle', { z: 0.231 }), 'sway'],
    [187, grip('lead', { z: 0.327 }), 'rest'],
  ],
  feet: (g) =>
    g > 0
      ? [
          [70],
          [77, 0.024, 0.154, 9, 0, 17],
          [86, -0.242, 0.274, 23, 0.139, 47],
          [92, -0.298, 0.29, 26, 0.226, 55],
          [101, -0.263, 0.271, 28, 0.194, 52],
          [116, -0.188, 0.241, 18, 0.124, 37],
          [130, 0.024, 0.154, 9, 0, 16],
          [136],
        ]
      : [],
  extra: {
    arm(g, t, b, q) {
      if (g > 0) {
        const w = gate(t, 8, 24, 163, 182)
        return {
          adjust(q, b) {
            if (!w) return
            const glance = gate(t, 11, 25, 162, 181)
            const shoot = gate(t, 47, 73, 125, 142)
            const initial = b.look.clone()
            for (let pass = 0; pass < 3; pass++) {
              const aim = lookAtPhone(b, t)
              const spot = lens.clone().addScaledVector(rot(cameraFrame, X), -0.072 * (1 - shoot))
              const target = rot(aim, spot)
                .add(b.p.hand_r)
                .sub(b.local('head', [0.095, 0.091, 0]))
              const look = align(rot(b.look, X), target).multiply(b.look)
              b.look = initial.clone().slerp(look, glance * 0.88)
              b.r.neck_01 = b.chest.clone().slerp(b.look, 0.46)
              b.bone('head', 'neck_01', [0.012, 0.062, 0], b.look)
            }
            q.slerp(lookAtPhone(b, t), w)
          },
        }
      }
      const w = gate(t, 71, 87, 121, 140)
      const sway = gate(t, 97, 112, 121, 135)
      const target = b.local('spine_03', [0.201 - sway * 0.041, 0.173 + 0.046 * sway, -0.122 + sway * 0.009])
      const lateral = [0.255 + w * 0.098, 0.085 - w * 0.173]
      return {
        ...fixed(b, g, [-0.12, 0.987, 0.13], [0.9, 0.12, -0.403], w),
        target,
        strength: w,
        digits: {
          lateral: w
            ? lateral.map((v, i) => v * w + (0.087 - 0.058 * i) * q[8] * (1 - 0.7 * q[11 + i]) * (1 - w))
            : undefined,
        },
      }
    },
  },
})
const gasp = h('shell', { x: 0.193, y: 0.147, z: 0.158, spread: 1.45, shape: 'open' })
const breeze = hand('fan', 0.249, 0.158, 0.289, { turn: 55, spread: 1.25, out: 0.75, up: 0.108 })
const faint = hand('arch', 0.133, 0.339, 0.079, {
  shape: 'flat',
  spread: 0.84,
  up: 0.229,
  out: 1.36,
  turn: 76,
})
export const swoon = take({
  id: 'Swoon',
  label: 'Swoon',
  cue: 'Gasp, fan the air and fold into a melodramatic faint.',
  frames: 189,
  hit: 123,
  yaw: 14,
  body: [
    [11, 0.8, -0.041, -0.05, 10, -21, -6, 4, -43, -12],
    [19, 0.829, 0.026, 0.006, -12, -21, 4, -21, -42, 11],
    [28, 0.794, 0.086, -0.026, -4, -16, 13, 1, -37, 21],
    [45, 0.778, 0.099, -0.062, 4, -18, 16, 5, -38, 17],
    [52, 0.803, 0.071, -0.035, -7, -22, 8, -12, -37, 15],
    [67, 0.807, 0.025, -0.029, -6, -15, 4, -12, -31, 9],
    [80, 0.773, -0.055, -0.061, 4, -12, -11, 9, -18, -16],
    [92, 0.734, -0.09, -0.095, 10, 0, -18, 13, -8, -24],
    [102, 0.811, -0.061, 0.008, -12, 16, 4, -21, 6, 8],
    [111, 0.78, -0.004, 0.061, -25, 19, 19, -32, 3, 24, 4, -9, 3, 16],
    [123, 0.58, 0.084, 0.035, -42, 12, 33, -68, -1, 42, 0, -13, 6, 21],
    [133, 0.565, 0.106, 0.047, -39, 11, 32, -63, 2, 38, 0, -14, 6, 20],
    [143, 0.631, 0.086, 0.023, -29, 14, 19, -49, -23, 25, 2, -5, 4, 17],
    [150, 0.67, 0.06, -0.044, -7, 16, 9, 13, -28, 4],
    [164, 0.751, -0.019, -0.105, 28, 2, 1, 39, -5, 3],
    [178, 0.828, 0.006, -0.02, -3, -11, 2, -4, -14],
  ],
  hands: [
    [12, 'lead', 'open'],
    [22, h(gasp, { z: 0.139 }), h(gasp, { z: 0.145 })],
    [32, gasp, h(gasp, { z: 0.163 })],
    [44, h(gasp, { z: 0.154 }), h(gasp, { z: 0.163 })],
    [55, breeze, h('heart', { z: 0.006, x: 0.198 })],
    [78, breeze, pat],
    [90, 'open', 'palm'],
    [101, h('raise', { x: 0.208, z: 0.374, turn: 21 }), 'away'],
    [111, h('arch', { z: 0.225, y: 0.41 }), 'wings'],
    [123, faint, h('lowSide', { y: -0.165, z: 0.531, turn: -28 })],
    [135, h(faint, { z: 0.04 }), h('lowSide', { y: -0.212, z: 0.482, turn: -46 })],
    [144, h(faint, { z: 0.061, y: 0.387 }), 'lowSide'],
    [155, h('open', { turn: 21 }), 'stop'],
    [164, 'low', 'lowSide'],
    [177, 'pocket', 'rest'],
  ],
  feet: (g) => (g > 0 ? stride(g, 84, 104, 157, 181, 0.144, 0.267, 23, 0.157) : []),
  extra: {
    arm(g, t, b, q) {
      if (g < 0) return
      const w = gate(t, 43, 55, 79, 91),
        p = ((t - 45) * PI) / 6.9
      q[0] += w * 0.07 * sin(p)
      q[1] += w * 0.052 * cos(p)
      q[2] += w * 0.051 * sin(p)
      if (w) {
        q[4] += w * 21 * sin(p - 0.7)
        q[3] += w * 9 * cos(p)
        return
      }
      return fixed(b, g, [0.04, 0.55, -0.92], [-0.97, 0.1, 0.07], gate(t, 108, 123, 134, 148) * 0.86)
    },
  },
})
