import { TAU, PI, sin, cos } from './math.js'
import { mix, group, surface, trim, stitch, oval, box, buckle, bell, piece } from './tailor.js'
import { fabric, solid } from './surfaces.js'

function curve(points, v) {
  const p = v * (points.length - 1),
    i = Math.min(points.length - 2, Math.floor(p)),
    u = p - i
  const a = points[i],
    b = points[i + 1]
  return a.map((x, j) => {
    const d = b[j],
      l = (d - (points[i - 1] ?? a)[j]) * 0.5,
      r = ((points[i + 2] ?? b)[j] - x) * 0.5
    return mix(x, d, u * u * (3 - 2 * u)) + u * (1 - u) * ((1 - u) * l - u * r)
  })
}
const profile = [
  [0, 1],
  [0.12, 1],
  [0.31, 0.979],
  [0.49, 0.957],
  [0.66, 0.936],
  [0.81, 0.91],
  [0.92, 0.864],
  [0.978, 0.796],
  [1, 0.726],
  [1.01, 0.605],
  [1.014, 0.453],
  [1.012, 0.28],
  [1.011, 0.136],
  [1.01, 0.0004],
]

export function western(dark = false) {
  const felt = fabric('felt', dark ? 0x945534 : 0xe0b87a)
  const binding = fabric('twill', dark ? 0x6b361e : 0xc0935a)
  const hide = fabric('hide', dark ? 0x47291f : 0x663d28)
  const trimLeather = solid(dark ? 0x2e1c19 : 0x412414, 0.02, 0.62)
  const seam = solid(dark ? 0xb88a5d : 0xd5ae78, 0.06, 0.66)
  const brass = fabric('brushed', dark ? 0xe2bb80 : 0xe1ad63)
  const title = dark ? 'Chestnut cattleman' : 'Sandstone cattleman'
  return piece('head', title, (origin) => {
    const h = group(
      origin,
      [dark ? -0.005 : -0.014, dark ? 0.128 : 0.138, 0],
      [dark ? 0.043 : -0.04, 0, dark ? -0.036 : 0.113],
    )
    const rx = 0.108,
      rz = 0.092,
      H = dark ? 0.124 : 0.131
    const brim = (u, v) => {
      const t = TAU * u,
        c = cos(t),
        s = sin(t)
      const radX = mix(rx - 0.012, dark ? 0.212 - 0.003 * c : 0.19 - 0.027 * c, v)
      const radZ = mix(rz - 0.014, dark ? 0.184 - 0.008 * c : 0.169 - 0.024 * c, v)
      const curl = (dark ? 0.068 : 0.052) * (1 + 0.07 * s) * s ** 4 * v ** 2.65
      const dip = ((dark ? -0.018 : -0.006) * Math.max(0, c) ** 3 + 0.011 * Math.max(0, -c) ** 3) * v ** 1.37
      const y = curl + dip + 0.0034 * sin(3 * t + 0.1) * v * v + 0.0014 * sin(2 * t) * v - 0.003 * sin(PI * v)
      return [radX * c, y, radZ * s]
    }
    for (const f of [-1, 1]) {
      surface(
        h,
        felt,
        112,
        21,
        (u, v) => {
          const [x, y, z] = brim(u, v)
          const ao =
            (0.69 + 0.31 * (1 - bell(v - 0.068, 0.24)) + 0.043 * bell(v - 0.915, 0.043)) * (f < 0 ? 0.84 : 1)
          return [x, y + f * 0.0026, z, ao, x * 7, z * 7]
        },
        [1, 1],
        true,
        f < 0,
      )
    }
    trim(h, binding, (u) => brim(u, 0.993), 0.0046, 108)
    const edge = (u, dy) => {
      const a = brim(u, 0.941)
      a[1] += dy
      return a
    }
    trim(h, trimLeather, (u) => edge(u, 0.00232), 0.00062, 100)
    stitch(h, seam, (u) => edge(u, 0.00261), 132, 0.00068, 0.57)
    const crown = (u, t) => {
      const c = cos(u * TAU),
        s = sin(u * TAU),
        [level, radius] = curve(profile, t)
      const x = c * radius,
        z = s * radius
      const pinch = bell(x - 0.59, 0.31) * bell(Math.abs(z) - 0.62, 0.26) * bell(level - 0.73, 0.29)
      const side = bell(x + 0.18, 0.55) * bell(Math.abs(z) - 0.84, 0.18) * bell(level - 0.78, 0.19)
      const ridge = bell(z, dark ? 0.31 : 0.354) * bell(level - 1, 0.212) * (0.99 - 0.35 * x ** 4)
      const ox = rx * x * (1 - 0.09 * pinch) - 0.0043 * level
      const oz = rz * z * (1 - 0.18 * pinch - 0.081 * side - 0.038 * c * level)
      const oy = H * level - (dark ? 0.028 : 0.033) * ridge - 0.007 * x * level - 0.0057 * pinch - 0.003
      const shade =
        0.59 +
        0.41 * (1 - bell(level - 0.196, 0.077)) -
        0.24 * ridge -
        0.136 * pinch -
        0.13 * side +
        0.035 * bell(level - 0.952, 0.069)
      return [ox, oy, oz, shade, u * 4, t * 1.53]
    }
    surface(h, felt, 112, 65, crown)
    const strap = (u, v, k = 0) => {
      const c = cos(u * TAU),
        s = sin(u * TAU)
      const level = v * 0.023 + 0.0045 + 0.0016 * s * s
      const r = 1.027 - 0.024 * v + 0.004 * sin(v * PI)
      return [
        c * (rx * r + k) - level * 0.031,
        level,
        (rz * r + k) * s,
        1 - 0.23 * bell(v, 0.098) - 0.134 * bell(v - 1, 0.068),
      ]
    }
    surface(h, hide, 104, 12, strap, [6, 0.227])
    for (const v of [0, 1]) trim(h, trimLeather, (u) => strap(u, v), 0.0014)
    for (const v of [0.135, 0.865]) stitch(h, seam, (u) => strap(u, v, 0.00023), 77, 0.00052)
    for (const side of [-1, 1]) {
      const p = group(h, [-0.017, 0.017, side * 0.0925], [0, -side * 1.722, 0])
      box(p, hide, [0.0058, 0.019, 0.066], [0.0006, 0.0002, 0.005], 0.0027)
      box(p, trimLeather, [0.0054, 0.025, 0.007], [0.004, 0, -0.025], 0.0012)
      box(p, hide, [0.005, 0.024, 0.006], [0.004, 0, 0.023], 0.0016)
      buckle(p, brass, [0.0058, 0, 0], 0.035, 0.025, 0.0022)
      for (const z of [-0.012, -0.004, 0.004, 0.012])
        oval(p, trimLeather, [0.0008, 0.00135, 0.00135], [0.0035, 0, z])
      for (const i of [0.128, 0.355]) {
        const t = side * TAU * i
        const stud = group(h, strap(side * i, 0.5, 0.0005).slice(0, 3), [0, -t, 0])
        oval(stud, trimLeather, [0.002, 0.007, 0.007], [0, 0, 0])
        oval(stud, brass, [0.0029, 0.0057, 0.0057], [0.00066, 0, 0])
        oval(stud, trimLeather, [0.0009, 0.0018, 0.0018], [0.003, 0, 0])
      }
    }
  })
}
