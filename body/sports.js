import { TAU, PI, sin, cos } from './math.js'
import { piece, mix, powSign, group, trim, line, surface, oval, box, buckle, bell, stitch } from './tailor.js'
import { fabric, solid } from './surfaces.js'

const sides = ['_l', '_r']
const band = () => fabric('knit', 0x3c4856)
const red = () => fabric('knit', 0xa84e36)
const cream = () => fabric('knit', 0xe7dabb)
function terry(parent, profile, n) {
  const seam = solid(0x39404b, 0.0, 0.81)
  const stripes = [
    [band(), 0, 0.233],
    [cream(), 0.233, 0.363],
    [red(), 0.363, 0.634],
    [cream(), 0.634, 0.766],
    [band(), 0.766, 1],
  ]
  for (const [material, a, b] of stripes) {
    surface(parent, material, 88, 6, (u, t) => {
      const v = mix(a, b, t)
      const edge = bell(v, 0.056) + bell(1 - v, 0.056)
      const w = 0.00061 * sin(TAU * (16 * u + v * 0.33)) + 0.00028 * cos(TAU * (36 * u - v * 0.55))
      const r = 0.0016 * sin(PI * v) - edge * 0.0023 + 0.0003 * sin(PI * t) + w
      return [...profile(u, v, r), 1 - edge * 0.18 + 0.048 * sin(TAU * u * 22), u * n, v * 0.51]
    })
  }
  for (const v of [0, 1]) {
    trim(parent, seam, (u) => profile(u, v, -0.0029), 0.0026)
    surface(
      parent,
      band(),
      88,
      4,
      (u, w) => [...profile(u, v + (0.5 - v) * 0.11 * w, -0.0026 - 0.013 * w), 1 - 0.69 * w],
      [n, 0.16],
      true,
      v === 1,
    )
  }
}
function wrist(s) {
  return piece('lowerarm' + s, 'Wristband' + s, (o) => {
    terry(
      o,
      (u, v, r) => {
        const a = TAU * u,
          w = 0.036 + 0.005 * v + r
        return [
          powSign(cos(a), 0.86) * w - 0.002 * v,
          -0.221 + 0.05 * v + 0.0007 * sin(2 * a),
          powSign(sin(a), 0.86) * (w + 0.0012),
        ]
      },
      3,
    )
  })
}
export function sports() {
  const head = piece('head', 'Court band', (o) => {
    terry(
      o,
      (u, v, r) => {
        const a = TAU * u,
          c = cos(a),
          s = sin(a)
        const front = Math.max(c, 0)
        const rx = 0.111 - 0.0046 * v,
          rz = 0.094 - 0.0044 * v * v
        const y = 0.086 + 0.043 * v + 0.005 * c + 0.0016 * sin(2 * a)
        return [
          -0.004 - 0.004 * v + powSign(c, 0.896) * (rx + r - 0.005 * v * front),
          y,
          powSign(s, 0.91) * (rz + r),
        ]
      },
      7,
    )
  })
  return [head, ...sides.map(wrist)]
}
function wrap(s, hide, stitching, buckle) {
  return piece('lowerarm' + s, 'Wrist wrap' + s, (o) => {
    const profile = (u, v, r = 0) => {
      const a = TAU * u,
        rad = 0.035 + 0.005 * v + 0.0006 * cos(v * PI * 6) + r
      return [
        powSign(cos(a), 0.875) * rad - 0.001,
        -0.22 + 0.046 * v + 0.002 * sin(a),
        powSign(sin(a), 0.87) * (rad + 0.0015),
      ]
    }
    surface(o, hide, 52, 19, (u, v) => [...profile(u, v), 1 - 0.12 * cos(v * PI * 4)], [3, 0.53])
    for (const v of [0, 1]) {
      trim(o, stitching, (u) => profile(u, v), 0.00156, 42)
      surface(
        o,
        hide,
        52,
        4,
        (u, w) => profile(u, v + (0.5 - v) * 0.06 * w, -0.011 * w),
        [3, 0.142],
        true,
        v === 1,
      )
    }
    for (const v of [0.085, 0.906]) stitch(o, stitching, (u) => profile(u, v), 27, 0.00077)
    const m = s === '_r' ? 1 : -1
    const p = group(o, [0, -0.197, 0.0384 * m], [0, (-PI / 2) * m, 0])
    box(p, hide, [0.007, 0.031, 0.035], [0, 0, 0], 0.0027)
    box(p, buckle, [0.005, 0.032, 0.005], [0.003, 0, 0.008], 0.002)
  })
}
export function lifting() {
  const hide = fabric('hide', 0x653e2e),
    leather = fabric('hide', 0x835139),
    piping = solid(0x382621, 0.05, 0.6)
  const stitchColor = solid(0xd3ad75, 0.02, 0.65)
  const brass = fabric('brushed', 0xe2ba7f)
  const belt = piece('spine_01', 'Power belt', (g) => {
    const strap = (u, v, r = 0) => {
      const c = cos(TAU * u),
        s = sin(TAU * u)
      const width = 0.079 - 0.011 * c
      const yr = 0.038 + 0.0018 * c + width * (v - 0.5)
      const x = 0.0915 - 0.005 * v + 0.004 * sin(PI * v) + r
      const z = 0.119 - 0.009 * v + 0.001 * sin(PI * v) + r
      return [x * powSign(c, 0.836), yr, z * powSign(s, 0.838), 1 - 0.08 * cos(v * TAU)]
    }
    surface(g, hide, 88, 14, strap, [5, 0.58])
    const tail = (u, v) => strap((u - 0.42) * 0.36, v * 0.86 + 0.07, 0.005)
    surface(g, leather, 54, 10, tail, [2, 0.52], false)
    for (const f of [0, 1]) {
      trim(g, piping, (u) => strap(u, f, -0.001), 0.0038)
      surface(
        g,
        hide,
        88,
        4,
        (u, v) => strap(u, f + (0.5 - f) * v * 0.087, -0.002 - 0.016 * v),
        [5, 0.193],
        true,
        f === 1,
      )
      stitch(g, stitchColor, (u) => strap(u, 0.055 + f * 0.89, 0.00018), 72, 0.00072)
      line(
        g,
        piping,
        Array.from({ length: 47 }, (_, j) => tail(j / 46, f)),
        0.00172,
      )
      stitch(g, stitchColor, (u) => tail(u, 0.073 + 0.854 * f), 29, 0.00062)
    }
    buckle(g, brass, [0.101, 0.04, 0], 0.082, 0.06, 0.0048)
    for (const v of [-1, 1]) {
      const p = group(g, [0.088, 0.04, v * 0.059], [0, -v * 0.38, 0])
      box(p, hide, [0.011, 0.068, 0.013], [0, 0, 0], 0.0027)
      box(p, piping, [0.012, 0.051, 0.008], [0, 0, 0.0031], 0.0021)
    }
    for (const j of [0, 1, 2, 3]) {
      const a = 0.097 + 0.031 * j
      const p = group(g, strap(a, 0.5, 0.005).slice(0, 3), [0, -a * TAU, 0])
      oval(p, brass, [0.0016, 0.0044, 0.0044], [0, 0, 0])
      oval(p, piping, [0.0018, 0.0027, 0.0027], [0.00025, 0, 0])
    }
  })
  return [belt, ...sides.map((s) => wrap(s, hide, piping, brass))]
}

export function wraps(side) {
  const cloth = fabric('twill', 0xcbbd9f),
    charcoal = fabric('twill', 0x393c41)
  const thread = solid(0xd5c2a7, 0.02, 0.74),
    edge = solid(0xad9d7f, 0.01, 0.67)
  return [
    piece('lowerarm' + side, 'Sparring tape' + side, (g) => {
      const tape = (u, y, r) => {
        const t = TAU * u
        const k = (y + 0.224) / 0.113
        const w = 0.035 + 0.011 * k + 0.0008 * sin(2 * t + 5 * k) + r
        return [powSign(cos(t), 0.9) * w - 0.002 * k, y, powSign(sin(t), 0.88) * (w + 0.001)]
      }
      const layers = [
        [-0.222, 0.031, -0.002, 0],
        [-0.2, 0.031, 0.003, -0.001],
        [-0.18, 0.035, 0.009, 0.008],
        [-0.162, 0.036, -0.01, 0.004],
        [-0.139, 0.028, 0.002, 0],
      ]
      for (const [i, [y, h, a, b]] of layers.entries()) {
        const front = (u, v) => {
          const ang = u * TAU
          const wave = a * sin(ang) + b * cos(ang)
          return tape(u, y + wave + v * h, 0.0031 * (1 - v) + 0.00062 * sin(PI * v))
        }
        surface(
          g,
          cloth,
          58,
          9,
          (u, v) => [...front(u, v), 1 - 0.225 * v * v - 0.12 * bell(v, 0.057)],
          [3, 0.39],
        )
        trim(g, i === 0 ? edge : thread, (u) => front(u, 0), 0.00112, 44)
      }
      for (const y of [-0.222, -0.111])
        surface(g, cloth, 44, 3, (u, v) => tape(u, y, 0.001 - 0.012 * v), [3, 0.13], true, y > -0.2)
      const cuff = (u, v) => tape(u, -0.22 + 0.032 * v + 0.0015 * cos(TAU * u), 0.0061 + 0.0012 * sin(PI * v))
      surface(g, charcoal, 64, 8, cuff, [3, 0.32])
      for (const v of [0, 1]) {
        trim(g, charcoal, (u) => cuff(u, v), 0.00177, 42)
        stitch(g, thread, (u) => cuff(u, 0.097 + 0.806 * v), 34, 0.00071, 0.56)
      }
      const m = side === '_r' ? 1 : -1
      const tab = group(g, [0, -0.202, 0.045 * m], [0, (-PI / 2) * m, 0])
      box(tab, charcoal, [0.006, 0.028, 0.03], [0, 0, 0], 0.0021)
      for (const z of [-1, 1])
        box(tab, thread, [0.002, 0.014, 0.0028], [0.003, 0, 0.0036 * z], 0.0007, [-0.4, 0, 0])
    }),
  ]
}
