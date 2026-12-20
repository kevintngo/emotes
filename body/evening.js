import { PI, TAU, sin, cos } from './math.js'
import { piece, group, surface, trim, line, bell, powSign, oval, box } from './tailor.js'
import { fabric, solid } from './surfaces.js'

export function bow() {
  const cloth = fabric('satin', 0x423b44),
    fold = fabric('satin', 0x241f29),
    edge = solid(0x5b5059, 0.09, 0.39)
  const pearl = solid(0xe7d5ac, 0.38, 0.29)
  return [
    piece('spine_03', 'Satin bow tie', (origin) => {
      const p = group(origin, [0.104, 0.131, 0], [0.054, 0, 0.283])
      for (const g of [-1, 1]) {
        const front = (u, v, r = 0) => {
          const t = TAU * u,
            s = powSign(sin(t), 0.52),
            c = powSign(cos(t), 0.63)
          const pinch = (1 - v) ** 1.63
          const z = (0.005 + 0.063 * v + 0.007 * v * v * Math.abs(s) ** 1.34) * g
          const x = 0.011 * c + 0.003 * sin(PI * v) - 0.01 * v * v - 0.004 * pinch * cos(s * 6) * c
          const y = s * (0.009 + 0.024 * sin(v * 1.54)) + 0.0024 * v
          const shade =
            0.68 + 0.32 * sin(Math.min(1, v * 1.64) * 1.57) - 0.22 * pinch * bell(Math.abs(s) - 0.47, 0.18)
          return [x + c * r, y + s * r, z, shade]
        }
        surface(p, cloth, 44, 28, front, [2, 0.91], true, g === 1)
        trim(p, edge, (u) => front(u, 1), 0.0011, 43)
        const back = (u, v) => {
          const [x, y, z] = front(u, v)
          return [x - 0.004 * v, y * 1.012 - 0.003 * v, z * 1.064]
        }
        surface(p, fold, 44, 16, back, [2, 0.93], true, g === 1)
        trim(p, fold, (u) => back(u, 1), 0.00116, 42)
        surface(
          p,
          fold,
          44,
          6,
          (u, v) => {
            const [x, y, z] = front(u, 1)
            return [x * (1 - v) - 0.014 * v, y * (1 - v), z + g * 0.0016 * v, 0.89 - 0.28 * v]
          },
          [1, 0.4],
          true,
          g === 1,
        )
        line(
          p,
          fold,
          [
            [-0.002, 0.003, 0.013 * g],
            [-0.001, 0.009, 0.033 * g],
            [-0.007, 0.014, 0.06 * g],
          ],
          0.00139,
        )
      }
      box(p, fold, [0.042, 0.026, 0.029], [-0.014, -0.002, 0], 0.006)
      box(p, cloth, [0.033, 0.036, 0.035], [0.011, 0, 0], 0.008)
      for (const k of [-1, 1])
        line(
          p,
          edge,
          [
            [0.0245, -0.016, 0.01 * k],
            [0.0283, -0.002, 0.014 * k],
            [0.0245, 0.015, 0.011 * k],
          ],
          0.00086,
        )
      for (let i = 0; i < 2; i++) {
        const pos = [i ? 0.113 : 0.106, 0.079 - i * 0.033, 0]
        oval(origin, fold, [0.004, 0.0059, 0.0059], pos)
        oval(origin, pearl, [0.003, 0.0033, 0.0033], [pos[0] + 0.0022, pos[1], 0])
      }
    }),
  ]
}

export function shades() {
  const frame = fabric('hide', 0x29242a),
    gloss = solid(0x171a20, 0.33, 0.22)
  const lens = solid(0x25323a, 0.68, 0.146)
  const screw = fabric('brushed', 0xd8bf91)
  return [
    piece('head', 'Smoke shades', (root) => {
      const g = group(root, [0.11, 0.078, 0], [0, 0, -0.092])
      for (const d of [-1, 1]) {
        const side = group(g, [-0.008, 0, d * 0.052], [0, -d * 0.294, 0])
        const glass = (u, v) => {
          const t = u * TAU,
            h = powSign(sin(t), 0.7),
            s = powSign(cos(t), 0.78)
          const z = 0.042 * s * v * (1 + h * v * 0.096),
            y = 0.03 * h * v + d * z * 0.059
          const x = 0.007 * (1 - v * v) - 0.002 * s * y
          return [x, y, z, 1 - 0.36 * v * v * v, y * 17, z * 17]
        }
        surface(side, lens, 54, 14, glass)
        trim(side, gloss, (u) => glass(u, 1), 0.0051, 70)
        trim(
          side,
          frame,
          (u) => {
            const a = glass(u, 1)
            a[0] -= 0.0048
            return a
          },
          0.0042,
          70,
        )
        line(
          g,
          gloss,
          [
            [-0.004, 0.019, 0.008 * d],
            [-0.009, 0.034, 0.045 * d],
            [-0.014, 0.035, 0.075 * d],
            [-0.019, 0.029, 0.095 * d],
          ],
          0.0053,
        )
        line(
          g,
          gloss,
          [
            [-0.019, 0.028, 0.094 * d],
            [-0.052, 0.024, 0.097 * d],
            [-0.104, 0.019, 0.095 * d],
            [-0.142, 0.013, 0.091 * d],
            [-0.167, -0.008, 0.077 * d],
          ],
          0.0058,
        )
        box(g, gloss, [0.027, 0.017, 0.012], [-0.029, 0.027, d * 0.095], 0.0045)
        for (const z of [-0.022, -0.031]) oval(g, screw, [0.002, 0.002, 0.001], [z, 0.027, d * 0.101])
        line(
          g,
          screw,
          [
            [-0.055, 0.025, d * 0.102],
            [-0.048, 0.025, d * 0.102],
          ],
          0.00142,
        )
      }
      line(
        g,
        gloss,
        [
          [0.002, 0.016, -0.016],
          [0.002, 0.022, 0],
          [0.002, 0.016, 0.016],
        ],
        0.0059,
      )
    }),
  ]
}
