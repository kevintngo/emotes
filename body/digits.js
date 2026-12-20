import { V, rz, rx, ry, basis, imul, side } from './math.js'
export const digits = ['index', 'middle', 'ring', 'pinky', 'thumb']
export const length = [
  [0.038, 0.023, 0.018],
  [0.042, 0.026, 0.0185],
  [0.039, 0.024, 0.018],
  [0.032, 0.019, 0.016],
  [0.035, 0.025, 0.021],
]
export const radius = [0.0101, 0.0105, 0.0097, 0.0087, 0.0125]
export const shapes = {
  open: [0.04, 0.06, 0.08, 0.12, 0.18],
  flat: [0, 0, 0, 0, 0.13],
  hold: [0.28, 0.35, 0.45, 0.5, 0.42],
  easy: [0.17, 0.237, 0.316, 0.38, 0.25],
  loose: [0.39, 0.46, 0.53, 0.61, 0.42],
  fist: [0.934, 0.98, 0.97, 0.94, 0.92],
  point: [0, 0.93, 0.93, 0.93, 0.65],
  two: [0.01, 0.01, 0.93, 0.93, 0.74],
  hook: [0.55, 0.61, 0.69, 0.72, 0.58],
  cup: [0.51, 0.57, 0.59, 0.66, 0.63],
  bar: [1, 1, 1, 1, 1],
  call: [0.03, 0.04, 0.085, 0.13, 0.45],
  snap: [0.03, 0.97, 0.97, 0.95, 0.05],
  hitch: [0.97, 0.99, 0.97, 0.95, 0.025],
  pinch: [0.48, 0.56, 0.7, 0.82, 0.68],
}
export const fingers = (x) => (typeof x === 'string' ? shapes[x] : x)
export function digitPose(g, i, j, opts = {}) {
  const { shape = 'easy', spread = 1, oppose = 0, pinch = 0 } = opts
  const a = fingers(shape)[i],
    s = i - 1.5
  const custom = opts.angles?.[i],
    ex = opts.spreadBy?.[i] ?? spread
  const d = opts.roll ?? 0
  if (i < 4) {
    const yaw = g * (opts.lateral?.[i] ?? -s * 0.058 * (1 - 0.7 * a) * ex)
    const curl = custom?.[j] ?? [1.3, 1.65, 1.028][j] * a + [0.038, 0.018, -0.008][j] * (1 - a) * ex
    const u = rz(-curl)
    if (!j) u.premultiply(ry(yaw)).premultiply(rx(g * s * 0.054))
    if (j === 0 && i === 0 && pinch) u.premultiply(ry(g * pinch * 0.405))
    return u
  }
  const curl = custom?.[j] ?? [0.3, 0.59, 0.58][j] * a
  const q = rz(-curl)
  if (!j) {
    const tuck = a + oppose
    const reach = V(0.79 - 0.296 * tuck, -0.162 - 0.708 * tuck, g * (-0.73 + 0.578 * tuck))
    const plane = V(-0.24 - 0.76 * tuck, 0.165 * (1 - tuck), -g * (1 - 0.66 * tuck))
    return basis(reach, plane)
      .multiply(rz(-0.012))
      .multiply(rx(g * d))
  }
  return q
}
export function baseOffset(g, i) {
  if (i === 4) return V(0.019, -0.004, -g * 0.026)
  return V([0.076, 0.079, 0.074, 0.066][i], 0.0012 - 0.0016 * (i - 1.3) ** 2, g * (i - 1.5) * 0.0208)
}
export function solveDigits(h, g, opts) {
  const s = side(g)
  let hand = 'hand' + s
  for (let i = 0; i < 5; i++) {
    let a = h.local(hand, baseOffset(g, i)),
      q = h.r[hand]
    for (let j = 0; j < 3; j++) {
      const key = digits[i] + '_0' + (j + 1) + s
      q = imul(q, digitPose(g, i, j, opts))
      h.set(key, a, q)
      a = h.local(key, V(length[i][j], 0, 0))
    }
    h.mark[digits[i] + s] = a
  }
}
