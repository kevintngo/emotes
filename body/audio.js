import { PI, TAU, sin, cos } from './math.js'
import { group, piece, trim, oval, line, box, powSign, stitch, surface } from './tailor.js'
import { fabric, solid } from './surfaces.js'

function cup(parent, mat, sections) {
  surface(
    parent,
    mat,
    72,
    (sections.length - 1) * 3,
    (u, v) => {
      const t = TAU * u,
        f = v * (sections.length - 1),
        i = Math.min(Math.floor(f), sections.length - 2),
        s = f - i
      const [z, r, hue = 1] = sections[i].map((x, j) => x + (sections[i + 1][j] - x) * s)
      return [r * cos(t), r * sin(t) * 1.065, z, hue, u * 4, v * 0.73]
    },
    [1, 1],
    true,
    true,
  )
}
function rim(g, m, r, z, f) {
  trim(g, m, (u) => [r * cos(u * TAU), r * 1.065 * sin(u * TAU), z], f, 56)
}
export function phones() {
  const leather = fabric('hide', 0x282931),
    pad = fabric('hide', 0x49372f)
  const black = solid(0x171921, 0.08, 0.53)
  const metal = fabric('brushed', 0xabb0b0)
  const gold = fabric('brushed', 0xc9a772)
  const mesh = fabric('twill', 0x32333b)
  const thread = solid(0xb19a76, 0.05, 0.68)
  return [
    piece('head', 'Studio headphones', (g) => {
      const p = group(g, [-0.014, 0.064, 0], [0, 0, 0.063])
      const arc = (u, v, r = 0) => {
        const a = (u - 0.5) * 2.82,
          t = v * TAU
        const s = sin(a),
          c = cos(a)
        const x = 0.024 * powSign(cos(t), 0.67)
        const offset = 0.0085 * powSign(sin(t), 0.75) + r
        return [x, (0.151 + offset) * c, (0.109 + offset) * s]
      }
      surface(p, leather, 34, 72, (u, v) => arc(v, u), [1.37, 5], true, true)
      for (const f of [0.131, 0.369]) {
        trimEnds(p, black, (u) => arc(u, f, -0.0026), 0.0024)
        stitch(p, thread, (u) => arc(u, f, 0.00022), 55, 0.00071, 0.61)
      }
      surface(
        p,
        pad,
        26,
        64,
        (u, v) => {
          const [x, y, z] = arc(0.109 + 0.782 * v, u, -0.0087)
          return [x * 0.93, y, z]
        },
        [1.46, 4],
        true,
        true,
      )
      for (const s of [-1, 1]) {
        const sub = group(p, [0, 0, 0], [0, s === 1 ? 0 : PI, 0])
        box(sub, metal, [0.034, 0.061, 0.008], [0, 0.057, 0.11], 0.0035, [-0.18, 0, 0])
        box(sub, leather, [0.041, 0.033, 0.017], [0, 0.082, 0.101], 0.0053, [-0.43, 0, 0])
        box(sub, gold, [0.0415, 0.005, 0.0175], [0, 0.07, 0.1065], 0.0023, [-0.41, 0, 0])
        cup(sub, pad, [
          [0.067, 0.021, 0.55],
          [0.072, 0.033, 0.81],
          [0.075, 0.041, 0.87],
          [0.082, 0.048, 0.95],
          [0.09, 0.049, 1],
          [0.101, 0.048, 0.91],
          [0.108, 0.04, 0.77],
          [0.11, 0.028, 0.49],
        ])
        rim(sub, black, 0.0484, 0.092, 0.0016)
        cup(sub, metal, [
          [0.103, 0.037],
          [0.104, 0.045],
          [0.107, 0.049],
          [0.111, 0.049],
          [0.114, 0.047],
          [0.115, 0.044],
        ])
        cup(sub, leather, [
          [0.113, 0.044],
          [0.115, 0.046],
          [0.121, 0.045],
          [0.128, 0.041],
          [0.132, 0.037],
          [0.133, 0.035],
        ])
        rim(sub, gold, 0.036, 0.132, 0.0022)
        rim(sub, black, 0.032, 0.133, 0.0011)
        surface(
          sub,
          mesh,
          56,
          9,
          (u, v) => {
            const x = v * 0.035 * cos(u * TAU),
              y = v * 0.037 * sin(u * TAU)
            return [x, y, 0.133 + 0.0025 * (1 - v * v), 1 - 0.21 * v * v, x * 15, y * 15]
          },
          [1, 1],
          true,
          false,
        )
        for (const k of [-1, 1]) {
          line(
            sub,
            metal,
            [
              [0, 0.056, 0.113],
              [k * 0.034, 0.041, 0.116],
              [k * 0.045, 0.018, 0.115],
              [k * 0.046, -0.003, 0.115],
            ],
            0.00395,
            false,
            22,
            10,
          )
          oval(sub, metal, [0.006, 0.008, 0.008], [k * 0.046, 0, 0.115])
          oval(sub, black, [0.002, 0.0044, 0.0044], [k * 0.051, 0, 0.115])
        }
        for (let i = -2; i <= 2; i++)
          box(sub, gold, [0.0022, 0.022 - 0.007 * Math.abs(i), 0.0024], [i * 0.0052, 0, 0.1357], 0.00102)
      }
    }),
  ]
}
function trimEnds(p, m, f, r) {
  line(
    p,
    m,
    Array.from({ length: 48 }, (_, j) => f(j / 47)),
    r,
  )
}

export function antenna() {
  const metal = fabric('brushed', 0xb5b8ae),
    baked = solid(0xbc512b, 0.31, 0.28),
    graphite = solid(0x2b333d, 0.27, 0.37)
  return [
    piece('head', 'Signal antenna', (root) => {
      const base = group(root, [-0.028, 0.193, 0.008], [0.103, 0, 0.247])
      oval(base, graphite, [0.03, 0.014, 0.03], [0, 0, 0], undefined, 36)
      oval(base, metal, [0.021, 0.011, 0.021], [0, 0.009, 0], undefined, 36)
      line(
        base,
        graphite,
        [
          [0, 0.011, 0],
          [0.002, 0.06, 0],
          [-0.007, 0.111, 0],
        ],
        0.0046,
        false,
        24,
        12,
      )
      line(
        base,
        metal,
        Array.from({ length: 112 }, (_, i) => {
          const t = i / 111,
            a = t * TAU * 5.25
          return [0.001 + 0.0107 * cos(a), 0.018 + 0.039 * t, 0.0107 * sin(a)]
        }),
        0.0027,
        false,
        116,
      )
      oval(base, metal, [0.0116, 0.011, 0.0116], [-0.005, 0.096, 0])
      oval(base, baked, [0.0204, 0.0204, 0.0204], [-0.008, 0.115, 0], undefined, 42)
    }),
  ]
}
