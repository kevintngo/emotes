import { PI, TAU, sin, cos } from './math.js'
import { piece, mix, powSign, group, trim, line, surface, oval, box, stitch } from './tailor.js'
import { fabric, solid } from './surfaces.js'

const brass = () => fabric('brushed', 0xe2ac4d)
const border = () => solid(0xffda91, 0.67, 0.24)
const pearl = () => solid(0xffefd1, 0.28, 0.28)
const coal = () => fabric('felt', 0x252033)
const ruby = () => solid(0xa51c28, 0.24, 0.23)
const enamel = () => solid(0x088377, 0.32, 0.16)

function edge(h, material, profile, n = 96) {
  surface(
    h,
    material,
    n,
    profile.length - 1,
    (u, v) => {
      const [y, x, z, light = 1] = profile[Math.round(v * (profile.length - 1))],
        a = TAU * u
      return [cos(a) * x, y, sin(a) * z, light]
    },
    [4, 1],
  )
}
function stripe(h, m, y, r1, r2, w) {
  trim(h, m, (u) => [r1 * cos(TAU * u), y, r2 * sin(TAU * u)], w, 96)
}

export function topHat() {
  return [
    piece('head', 'Velvet stovepipe', (origin) => {
      const a = group(origin, [-0.006, 0.118, 0.001], [0.042, 0, -0.046])
      const felt = coal(),
        gold = brass(),
        silk = fabric('satin', 0x982036)
      for (const dir of [-1, 1]) {
        surface(
          a,
          felt,
          96,
          10,
          (u, v) => {
            const t = TAU * u
            return [
              mix(0.095, 0.169, v) * cos(t),
              0.004 * dir - 0.008 * v + 0.028 * v * v * sin(t) ** 4,
              mix(0.081, 0.142, v) * sin(t),
              0.8 + 0.17 * v,
            ]
          },
          [4, 1],
          true,
          dir === -1,
        )
      }
      trim(
        a,
        fabric('twill', 0x14131f),
        (u) => [0.169 * cos(TAU * u), -0.008 + 0.028 * sin(TAU * u) ** 4, 0.142 * sin(TAU * u)],
        0.0042,
        88,
      )
      edge(a, felt, [
        [0, 0.113, 0.099, 0.8],
        [0.012, 0.113, 0.099],
        [0.065, 0.109, 0.095],
        [0.131, 0.114, 0.102],
        [0.159, 0.12, 0.107],
        [0.164, 0.12, 0.107],
        [0.168, 0.117, 0.104],
        [0.169, 0.108, 0.102],
        [0.167, 0.001, 0.001],
      ])
      stripe(a, fabric('hide', 0x343043), 0.163, 0.119, 0.106, 0.0025)
      edge(a, silk, [
        [0.006, 0.116, 0.102],
        [0.008, 0.117, 0.103],
        [0.013, 0.117, 0.103],
        [0.032, 0.116, 0.101],
        [0.046, 0.114, 0.099],
        [0.047, 0.111, 0.098],
      ])
      for (const y of [0.011, 0.043])
        stripe(a, gold, y, 0.116 - (y - 0.01) * 0.0625, 0.102 - (y - 0.01) * 0.0625, 0.00145)
      const pin = group(a, [0.082, 0.029, 0.072], [0, -0.837, 0])
      box(pin, gold, [0.007, 0.032, 0.028], [0, 0, 0], 0.002)
      box(pin, coal(), [0.009, 0.024, 0.02], [0, 0, 0], 0.002)
      oval(pin, enamel(), [0.006, 0.009, 0.007], [0.006, 0, 0])
      for (let i = 0; i < 2; i++) {
        const quill = group(pin, [0, 0.012, 0], [i ? 0.86 : 0.58, 0, -0.15])
        line(
          quill,
          gold,
          [
            [0, 0, 0],
            [0.006, 0.046, 0.002],
            [0.012, 0.107, 0.014],
          ],
          0.0015,
        )
        const height = i ? 0.079 : 0.119,
          mat = i ? silk : fabric('satin', 0x277f7c)
        surface(
          quill,
          mat,
          16,
          24,
          (u, v) => {
            const s = 2 * u - 1,
              a = 0.017 * (1 - 0.21 * i) * sin(PI * v) ** 0.58
            return [
              0.003 + 0.013 * v - 0.003 * s * s,
              height * v + 0.004 * Math.abs(s),
              0.02 * v * v + s * a,
              0.87 + 0.09 * cos(v * 123 - s * 12),
            ]
          },
          [1.3, 3],
          false,
        )
      }
    }),
  ]
}

export function crown() {
  return [
    piece('head', 'Garnet coronet', (origin) => {
      const o = group(origin, [-0.008, 0.109, 0], [-0.073, 0, 0.04])
      const gold = brass(),
        glint = border(),
        dark = fabric('brushed', 0xbb732b)
      edge(o, fabric('felt', 0x8e2532), [
        [0, 0.1, 0.091],
        [0.04, 0.107, 0.093],
        [0.072, 0.086, 0.071],
        [0.098, 0.061, 0.051],
        [0.106, 0.02, 0.018],
        [0.108, 0.001, 0.001],
      ])
      const scallop = (u, v) => {
        const a = u * TAU,
          spike = (1 - Math.abs(sin(PI * 8 * u))) ** 1.21
        const height = 0.062 + 0.064 * spike
        return [
          cos(a) * (0.11 + 0.021 * v + 0.007 * spike * v),
          height * v,
          sin(a) * (0.096 + 0.019 * v + 0.009 * spike * v),
        ]
      }
      surface(o, gold, 160, 9, scallop, [6, 1])
      trim(o, glint, (u) => scallop(u, 1), 0.0034, 160)
      stripe(o, dark, 0.003, 0.112, 0.098, 0.006)
      stripe(o, glint, 0.005, 0.114, 0.1, 0.0034)
      stripe(o, glint, 0.026, 0.119, 0.105, 0.0027)
      for (let k = 0; k < 8; k++) {
        const t = k / 8,
          r = TAU * t
        oval(o, glint, [0.009, 0.009, 0.009], scallop(t, 1))
        const gem = group(o, scallop(t, 0.395), [0, -r, 0])
        oval(gem, dark, [0.009, 0.024, 0.019], [0, 0, 0])
        oval(gem, glint, [0.01, 0.022, 0.017], [0.002, 0, 0])
        oval(gem, k % 2 ? enamel() : ruby(), [0.01, 0.017, 0.013], [0.006, 0, 0], undefined, 10)
        const p = scallop((k + 0.5) / 8, 0.69)
        oval(o, pearl(), [0.006, 0.006, 0.006], p)
      }
      for (let k = 0; k < 32; k++)
        oval(
          o,
          pearl(),
          [0.004, 0.004, 0.004],
          [0.117 * cos((TAU * k) / 32), 0.016, 0.103 * sin((TAU * k) / 32)],
          undefined,
          10,
        )
    }),
  ]
}

export function nightCap() {
  return [
    piece('head', 'Midnight cap', (origin) => {
      const hat = group(origin, [-0.009, 0.108, 0], [0, 0.4, 0.08])
      const felt = fabric('knit', 0x344f85),
        ice = fabric('knit', 0xbedaf2),
        cuff = fabric('knit', 0xf5e6c9)
      const folds = [
        [0, 0, 0.113, 0.099, 0],
        [0, 0.042, 0.114, 0.099, 0.07],
        [-0.006, 0.079, 0.1, 0.089, 0.18],
        [-0.021, 0.117, 0.085, 0.077, 0.38],
        [-0.047, 0.146, 0.069, 0.06, 0.73],
        [-0.084, 0.165, 0.055, 0.049, 1.16],
        [-0.124, 0.17, 0.047, 0.041, 1.7],
        [-0.156, 0.152, 0.037, 0.032, 2.25],
        [-0.176, 0.115, 0.026, 0.024, 2.86],
        [-0.176, 0.084, 0.016, 0.014, 3.19],
        [-0.163, 0.05, 0.003, 0.004, 3.49],
      ]
      function cloth(u, v) {
        const a = TAU * u,
          h = v * (folds.length - 1),
          i = Math.min(Math.floor(h), folds.length - 2)
        const [x, y, w, d, r] = folds[i].map((p, k) => mix(p, folds[i + 1][k], h - i))
        const nap = 0.0015 * sin(13 * a + 17 * v) + 0.0022 * sin(5 * a - 6 * v)
        return [
          x + cos(r) * (w + nap) * cos(a),
          y + sin(r) * (w + nap) * cos(a),
          (d + nap) * sin(a),
          0.94 + 0.06 * cos(13 * a + 17 * v),
          u * 5,
          v * 5,
        ]
      }
      for (let i = 0; i < 14; i++)
        surface(hat, i % 2 ? felt : ice, 88, 7, (u, v) => cloth(u, (i + v) / 14), [6, 3])
      edge(hat, cuff, [
        [-0.022, 0.091, 0.082],
        [-0.021, 0.112, 0.099],
        [-0.015, 0.118, 0.103],
        [0.017, 0.116, 0.104],
        [0.026, 0.113, 0.101],
        [0.027, 0.106, 0.095],
      ])
      for (let i of [-0.014, 0.019]) stripe(hat, ice, i, 0.116, 0.102, 0.0023)
      stitch(hat, solid(0x91aad1), (u) => [0.118 * cos(u * TAU), 0.004, 0.104 * sin(u * TAU)], 60, 0.0015)
      oval(hat, cuff, [0.035, 0.037, 0.035], [-0.164, 0.046, 0])
      for (let i = 0; i < 36; i++) {
        const a = 2.4 * i,
          t = (2 * i) / 36 - 1,
          rad = 0.028 * Math.sqrt(1 - t * t)
        oval(
          hat,
          cuff,
          [0.01, 0.012, 0.009],
          [-0.164 + rad * cos(a), 0.046 + t * 0.029, rad * sin(a)],
          undefined,
          9,
        )
      }
    }),
  ]
}

export function ribbons(right) {
  const band = fabric('twill', right ? 0xba3827 : 0x1b445b),
    thread = fabric('satin', right ? 0xffb866 : 0x93c4cd)
  return [
    piece('head', right ? 'Ember tie' : 'Harbor tie', (root) => {
      const knot = group(root, [-0.006, 0.107, 0], [right ? -0.045 : 0.04, 0, 0.059])
      function wrap(u, v, rad = 0) {
        const a = TAU * u,
          s = sin(a),
          c = cos(a),
          r = 0.0017 * sin(2 * a + v * PI) + rad
        return [
          powSign(c, 0.89) * (0.109 - 0.007 * v + r),
          0.042 * (v - 0.5) + 0.002 * sin(a * 2),
          powSign(s, 0.88) * (0.094 - 0.004 * v + r),
        ]
      }
      surface(knot, band, 84, 9, wrap, [5, 0.5])
      for (let t of [0.05, 0.91]) trim(knot, thread, (u) => wrap(u, t, 0.0004), 0.0017)
      oval(knot, band, [0.022, 0.025, 0.028], [-0.113, 0.001, 0])
      for (let g of [-1, 1]) {
        const len = g > 0 ? 0.152 : 0.096
        const tail = (v, w) => {
          const turn = (g > 0 ? 0.56 : 1.05) - 0.49 * sin(v * PI)
          return [
            -0.123 - len * v * cos(turn) + 0.003 * sin(w * PI),
            -0.009 - len * v * sin(turn) - 0.021 * v + (0.036 - 0.009 * v) * (w - 0.5),
            0.017 * g + 0.04 * g * v + 0.014 * sin(v * PI),
          ]
        }
        surface(knot, band, 9, 36, (u, v) => tail(v, u), [0.41, 1.91], false)
        line(
          knot,
          thread,
          Array.from({ length: 19 }, (_, i) => tail(i / 18, 0.091)),
          0.0015,
        )
      }
      const mark = group(knot, [0.108, 0, 0])
      for (let g of [-1, 1])
        box(mark, thread, [0.0016, 0.022, 0.004], [0, 0, g * 0.006], 0.0006, [-0.4, 0, 0])
    }),
  ]
}

export function foam() {
  return [
    piece('hand_r', 'Number one glove', (o) => {
      const red = fabric('felt', 0xd4512c),
        ivory = fabric('felt', 0xffdfae),
        dark = solid(0x752c24)
      const g = group(o, [0.021, -0.014, 0])
      const contour = [
        [-0.011, 0.057, 0.076],
        [0.005, 0.062, 0.081],
        [0.023, 0.067, 0.084],
        [0.056, 0.068, 0.089],
        [0.1, 0.069, 0.094],
        [0.157, 0.069, 0.094],
        [0.176, 0.065, 0.087],
        [0.192, 0.05, 0.073],
        [0.198, 0.019, 0.057],
        [0.198, 0.001, 0.001],
      ]
      surface(
        g,
        red,
        52,
        contour.length - 1,
        (u, v) => {
          const [x, d, w] = contour[Math.round(v * (contour.length - 1))]
          return [x, d * powSign(cos(u * TAU), 0.49), w * powSign(sin(u * TAU), 0.49)]
        },
        [3, 1],
        true,
        true,
      )
      box(g, red, [0.191, 0.101, 0.077], [0.269, 0, -0.055], 0.033)
      box(g, red, [0.102, 0.104, 0.06], [0.126, 0, -0.122], 0.028, [0, 0.68, 0])
      for (const side of [-1, 1]) {
        const y = side * 0.069
        box(g, ivory, [0.021, 0.005, 0.115], [0.039, y * 0.932, 0.001], 0.0015)
        box(g, ivory, [0.006, 0.005, 0.114], [0.021, y * 0.939, 0.001], 0.0016)
        for (let z of [-0.017, 0.023, 0.063]) {
          box(g, dark, [0.093, 0.004, 0.004], [0.146, y, z], 0.0013)
          box(g, ivory, [0.091, 0.004, 0.005], [0.145, y, z + 0.0035], 0.0015)
        }
        for (const z of [-0.073, -0.035])
          box(g, ivory, [0.165, 0.004, 0.005], [0.271, 0.0505 * side, z], 0.002)
        line(
          g,
          ivory,
          [
            [0.35, 0.05 * side, -0.073],
            [0.36, 0.044 * side, -0.069],
            [0.366, 0.036 * side, -0.055],
            [0.36, 0.044 * side, -0.04],
            [0.35, 0.05 * side, -0.035],
          ],
          0.0028,
        )
        line(
          g,
          ivory,
          [
            [0.077, y, -0.062],
            [0.107, y, -0.019],
            [0.132, y, -0.019],
            [0.13, y, 0.01],
          ],
          0.0033,
        )
      }
    }),
  ]
}
