import { T, V, PI, TAU, raw, orb, pipe, cyl, disk, ring, group, hose } from '../web/shape.js'
import { sin, cos, pow, abs, side, both } from './math.js'
import { joints, thigh, shin, bicep, forearm } from './rig.js'
import { digits, length, radius } from './digits.js'
const rubber = 0x242d35,
  ink = 0x303940,
  deep = 0x0f171b,
  metal = 0x556168,
  edge = 0x98a9a9
const palette = [0xeae9e1, 0xd4d9d6, 0xdd562d]
let panels
function sign(x, p) {
  return Math.sign(x) * pow(abs(x), p)
}
function sample(a, i, u, j) {
  const b = a[i][j] ?? 0,
    c = a[i + 1][j] ?? 0,
    p = a[Math.max(i - 1, 0)][j] ?? 0,
    n = a[Math.min(i + 2, a.length - 1)][j] ?? 0
  const m0 = (b - p) * (c - b) > 0 ? (2 * (b - p) * (c - b)) / (c - p) : 0,
    m1 = (n - c) * (c - b) > 0 ? (2 * (n - c) * (c - b)) / (n - b) : 0
  return b + (c - b) * u * u * (3 - 2 * u) + u * (1 - u) * (m0 * (1 - u) - m1 * u)
}
export function form(g, color, rows, curve = 0.87, kind = 'hull', m = 32, n = 3, warp = null) {
  const geo = new T.BufferGeometry(),
    pos = [],
    tri = []
  for (let j = 0; j <= n * (rows.length - 1); j++) {
    const i = Math.min(rows.length - 2, Math.floor(j / n)),
      u = j / n - i
    const [h, a, b, x, z] = [0, 1, 2, 3, 4].map((k) => sample(rows, i, u, k))
    for (let l = 0; l < m; l++) {
      const r = (l * TAU) / m
      const p = [x + a * sign(cos(r), curve), h, z + b * sign(sin(r), curve)]
      if (warp) warp(p, r, j)
      pos.push(...p)
      if (j > 0) {
        const start = (j - 1) * m,
          q = start + l,
          t = start + ((l + 1) % m)
        tri.push(q, q + m, t, t, q + m, t + m)
      }
    }
  }
  geo.setIndex(tri)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.computeVertexNormals()
  return raw(g, geo, color, [0, 0, 0], null, kind)
}
function diskset(g, p, s, rad, accent) {
  const [x, y, z] = p
  for (const [l, r, c, h] of [
    [-0.15, 1, ink, 0.3],
    [-0.015, 0.87, metal, 0.051],
    [0.018, 0.74, rubber, 0.044],
    [0.033, 0.57, deep, 0.016],
    [0.053, 0.235, accent, 0.043],
  ])
    disk(g, c, rad * r, rad * h, [x, y, z + s * l * rad], 'alloy', 28)
  ring(g, accent, 0.748 * rad, 0.041 * rad, [x, y, z + s * rad * 0.028], null, 'alloy', 32)
}
function fair(samples) {
  for (let i = 0; i < 3; i++) {
    const next = [samples[0]]
    for (let j = 0; j < samples.length - 1; j++)
      for (const u of [0.25, 0.75]) {
        next.push(samples[j].map((v, k) => v * (1 - u) + samples[j + 1][k] * u))
      }
    next.push(samples.at(-1))
    samples = next
  }
  return samples
}
function skull(g, cer, warm, accent) {
  const back = [
    [-0.015, 0.022, 0.034, 0.016],
    [0.003, 0.071, 0.062, 0.008],
    [0.036, 0.093, 0.077, 0],
    [0.081, 0.108, 0.087, 0.001],
    [0.131, 0.097, 0.079, -0.008],
    [0.176, 0.064, 0.059, -0.011],
    [0.194, 0.024, 0.024, -0.01],
    [0.196, 0, 0, -0.011],
  ]
  form(g, warm, fair(back), 0.98, 'hull', 48, 1, (p) => {
    if (p[0] > -0.03) {
      p[2] *= 1 - 0.24 * Math.min(1, (p[0] + 0.03) / 0.09)
      p[0] = -0.03 + 0.73 * (p[0] + 0.03)
    }
  })
  const profile = [
    [-0.036, 0, 0, 0.05],
    [-0.034, 0.021, 0.024, 0.049],
    [-0.026, 0.04, 0.04, 0.044],
    [-0.009, 0.056, 0.055, 0.036],
    [0.02, 0.072, 0.071, 0.024],
    [0.049, 0.085, 0.08, 0.015],
    [0.075, 0.091, 0.085, 0.009],
    [0.108, 0.094, 0.084, -0.002],
    [0.144, 0.078, 0.075, -0.004],
    [0.175, 0.061, 0.056, -0.007],
    [0.194, 0.032, 0.031, -0.009],
    [0.198, 0.016, 0.019, -0.01],
    [0.199, 0, 0, -0.01],
  ]
  form(g, cer, fair(profile), 0.845, 'hull', 64, 1)
  for (let s of both) {
    const a = [
      [-0.052, 0.016, 0.058],
      [-0.066, 0.058, 0.0685],
      [-0.061, 0.114, 0.072],
      [-0.044, 0.167, 0.061],
      [-0.031, 0.187, 0.033],
      [-0.028, 0.193, 0.004],
    ]
    hose(
      g,
      metal,
      0.00133,
      a.map(([x, y, z]) => [x, y, s * z]),
      'alloy',
      22,
    )
    diskset(g, [-0.039, 0.058, s * 0.078], s, 0.022, edge)
    hose(
      g,
      accent,
      0.00158,
      [
        [-0.085, 0.082, 0.057 * s],
        [-0.094, 0.08, 0.045 * s],
        [-0.101, 0.08, 0.034 * s],
      ],
      'paint',
      10,
    )
  }
  for (let z of [-0.008, 0, 0.008]) pipe(g, ink, 0.0018, [-0.104, 0.056, z], [-0.111, 0.084, z], 'rubber')
}
function trunk(nodes, cer, warm, accent) {
  const { pelvis: a, spine_01: b, spine_02: c, spine_03: d, neck_01: n, head: h } = nodes
  form(
    a,
    rubber,
    [
      [-0.084, 0.012, 0.022],
      [-0.074, 0.051, 0.051],
      [-0.036, 0.068, 0.075],
      [-0.001, 0.077, 0.095],
      [0.038, 0.077, 0.117],
      [0.079, 0.079, 0.1],
      [0.084, 0.005, 0.012],
    ],
    0.88,
    'rubber',
  )
  form(
    a,
    cer,
    [
      [-0.078, 0.009, 0.021],
      [-0.07, 0.048, 0.051],
      [-0.021, 0.086, 0.081, -0.003],
      [0.016, 0.094, 0.126, -0.006],
      [0.051, 0.092, 0.133, -0.004],
      [0.069, 0.086, 0.121, 0],
      [0.075, 0.074, 0.101],
      [0.077, 0.02, 0.027],
    ],
    0.77,
    'hull',
    40,
    4,
  )
  form(
    a,
    warm,
    [
      [0.049, 0.091, 0.129, -0.004],
      [0.051, 0.093, 0.134, -0.004],
      [0.057, 0.093, 0.133, -0.004],
      [0.06, 0.09, 0.129, -0.004],
    ],
    0.78,
    'hull',
  )
  form(
    b,
    ink,
    [
      [-0.061, 0.055, 0.072],
      [-0.018, 0.076, 0.092],
      [0.092, 0.07, 0.091],
      [0.126, 0.068, 0.094],
    ],
    0.82,
    'rubber',
  )
  form(
    b,
    warm,
    [
      [-0.014, 0.059, 0.079],
      [-0.01, 0.083, 0.11],
      [0.019, 0.082, 0.104],
      [0.052, 0.078, 0.098],
      [0.082, 0.078, 0.097],
      [0.088, 0.076, 0.096],
    ],
    0.86,
    'hull',
  )
  form(
    c,
    rubber,
    [
      [-0.051, 0.069, 0.087],
      [-0.012, 0.074, 0.093],
      [0.122, 0.075, 0.086],
    ],
    1,
    'rubber',
  )
  form(
    c,
    cer,
    [
      [-0.018, 0.068, 0.087],
      [-0.012, 0.08, 0.1],
      [0.024, 0.082, 0.104, 0.002],
      [0.064, 0.09, 0.115, 0.005],
      [0.085, 0.094, 0.12, 0.005],
      [0.096, 0.062, 0.081],
    ],
    0.84,
    'hull',
  )
  form(
    d,
    cer,
    [
      [-0.058, 0.042, 0.069],
      [-0.038, 0.09, 0.112],
      [-0.027, 0.098, 0.121],
      [-0.012, 0.104, 0.129],
      [0.039, 0.106, 0.14, 0.006],
      [0.083, 0.1, 0.15, 0.005],
      [0.118, 0.09, 0.144],
      [0.142, 0.079, 0.119, -0.002],
      [0.166, 0.061, 0.066, -0.009],
      [0.167, 0.014, 0.03],
    ],
    0.85,
    'hull',
    46,
    4,
  )
  for (let g of both) {
    const s = side(g)
    const p = nodes['clavicle' + s]
    orb(p, ink, [0.132, 0.122, 0.161], [0, 0.001, g * 0.092], null, 'rubber', 24)
    pipe(p, warm, 0.049, [0, 0, g * 0.07], [0, 0, g * 0.145], 'hull', 28, 0.84)
    const q = nodes['thigh' + s]
    orb(q, ink, [0.113, 0.119, 0.115], [0, 0, 0], null, 'rubber', 28)
    hose(
      d,
      warm,
      0.0034,
      [
        [-0.07, 0.064, 0.11 * g],
        [-0.084, 0.09, 0.075 * g],
        [-0.079, 0.13, 0.045 * g],
        [-0.065, 0.146, g * 0.029],
      ],
      'hull',
      14,
    )
    for (let j = 0; j < 3; j++)
      pipe(
        d,
        j === 0 ? accent : metal,
        0.0022,
        [-0.106, 0.043 - j * 0.012, g * 0.009],
        [-0.104, 0.043 - j * 0.012, g * 0.034],
        'paint',
      )
  }
  for (let [z, y, dz, dy] of [
    [-0.061, 0.071, 0.007, 0.015],
    [-0.05, 0.071, 0.005, 0.011],
  ]) {
    pipe(d, accent, 0.0032, [0.106, y, z], [0.106, y + dy, z + dz], 'paint', 10)
  }
  orb(n, ink, [0.11, 0.116, 0.111], [0, 0.008, 0], null, 'rubber', 28)
  cyl(n, metal, 0.044, 0.058, [0, 0.031, 0], null, 'alloy', 32)
  ring(n, warm, 0.043, 0.004, [0, 0.04, 0], [PI / 2, 0, 0], 'hull', 32)
  skull(h, cer, warm, accent)
}
function limbs(nodes, cer, warm, accent, g) {
  const s = side(g),
    u = nodes['upperarm' + s],
    v = nodes['lowerarm' + s],
    f = nodes['thigh' + s],
    h = nodes['calf' + s]
  const hub = (p, r, t) =>
    orb(p, t, [2 * r, 2 * r, 2 * r], [0, 0, 0], null, t === ink ? 'rubber' : 'hull', 32)
  hub(u, 0.071, cer)
  diskset(u, [0, 0.002, 0.069 * g], g, 0.022, edge)
  form(
    u,
    cer,
    [
      [-bicep + 0.019, 0.024, 0.026],
      [-bicep + 0.034, 0.044, 0.042],
      [-0.212, 0.049, 0.046],
      [-0.112, 0.054, 0.052],
      [-0.087, 0.054, 0.054],
      [-0.063, 0.051, 0.05],
    ],
    0.93,
    'hull',
  )
  form(
    u,
    ink,
    [
      [-0.085, 0.052, 0.05],
      [-0.052, 0.058, 0.057],
      [-0.015, 0.045, 0.046],
    ],
    1,
    'rubber',
  )
  form(
    u,
    accent,
    [
      [-0.077, 0.051, 0.051],
      [-0.075, 0.056, 0.055],
      [-0.064, 0.056, 0.055],
      [-0.061, 0.053, 0.052],
    ],
    0.961,
    'paint',
  )
  hub(v, 0.045, ink)
  diskset(v, [0, 0, 0.043 * g], g, 0.014, edge)
  form(
    v,
    cer,
    [
      [-forearm + 0.023, 0.025, 0.026],
      [-0.219, 0.03, 0.032],
      [-0.148, 0.036, 0.038, -0.002],
      [-0.072, 0.048, 0.048, -0.005],
      [-0.047, 0.047, 0.045, -0.003],
      [-0.029, 0.039, 0.04],
      [-0.023, 0.023, 0.025],
    ],
    0.846,
    'hull',
  )
  cyl(v, metal, 0.03, 0.016, [0, -0.228, 0], null, 'alloy', 30)
  cyl(v, rubber, 0.027, 0.025, [0, -0.241, 0], null, 'rubber', 30)
  form(
    f,
    cer,
    [
      [-thigh + 0.025, 0.044, 0.039],
      [-0.353, 0.057, 0.057],
      [-0.316, 0.059, 0.059],
      [-0.203, 0.07, 0.063, -0.008],
      [-0.093, 0.081, 0.07, -0.011],
      [-0.054, 0.075, 0.067, -0.004],
      [-0.03, 0.051, 0.049],
    ],
    0.905,
    'hull',
    38,
    4,
  )
  form(
    f,
    warm,
    [
      [-0.329, 0.058, 0.057],
      [-0.324, 0.06, 0.059],
      [-0.308, 0.061, 0.06],
      [-0.306, 0.059, 0.059],
    ],
    0.94,
  )
  hub(h, 0.058, ink)
  diskset(h, [0, 0, 0.054 * g], g, 0.023, edge)
  form(
    h,
    cer,
    [
      [-shin + 0.027, 0.026, 0.028],
      [-0.341, 0.037, 0.038],
      [-0.239, 0.042, 0.043, -0.003],
      [-0.162, 0.056, 0.052, -0.012],
      [-0.099, 0.063, 0.054, -0.012],
      [-0.062, 0.063, 0.055, -0.005],
      [-0.037, 0.048, 0.048],
      [-0.031, 0.032, 0.036],
    ],
    0.89,
    'hull',
    36,
    4,
  )
  orb(h, warm, [0.043, 0.092, 0.085], [0.038, -0.035, 0], [0, 0, -0.17], 'hull', 26)
  cyl(h, metal, 0.038, 0.012, [0, -0.349, 0], null, 'alloy', 28)
  cyl(h, ink, 0.032, 0.028, [0, -0.365, 0], null, 'rubber', 28)
}
function boots(nodes, cer, warm, accent, g) {
  const s = side(g),
    a = nodes['foot' + s],
    b = nodes['ball' + s]
  orb(a, ink, [0.086, 0.091, 0.086], [0, 0, 0], null, 'rubber', 26)
  diskset(a, [0, 0, g * 0.041], g, 0.013, accent)
  form(
    a,
    rubber,
    [
      [-0.08, 0.1068, 0.0388, 0.06335],
      [-0.077, 0.112, 0.0415, 0.061],
      [-0.074, 0.116, 0.042, 0.063],
      [-0.068, 0.116, 0.042, 0.063],
      [-0.064, 0.113, 0.041, 0.063],
    ],
    0.655,
    'rubber',
    44,
    3,
  )
  form(
    a,
    cer,
    [
      [-0.069, 0.112, 0.04, 0.063],
      [-0.065, 0.116, 0.043, 0.063],
      [-0.057, 0.117, 0.044, 0.063],
      [-0.043, 0.114, 0.045, 0.061],
      [-0.032, 0.11, 0.045, 0.058],
      [-0.017, 0.098, 0.044, 0.047],
      [-0.004, 0.073, 0.043, 0.024],
      [0.016, 0.052, 0.039, 0.005],
      [0.029, 0.041, 0.035, -0.001],
      [0.033, 0.032, 0.027, -0.004],
      [0.034, 0, 0, -0.003],
    ],
    0.812,
    'hull',
    52,
    3,
  )
  diskset(a, [0, 0.001, g * 0.039], g, 0.014, edge)
  form(
    b,
    warm,
    [
      [-0.023, 0.029, 0.036, 0.03],
      [-0.014, 0.035, 0.041, 0.03],
      [-0.001, 0.033, 0.038, 0.022],
      [0.013, 0.02, 0.03, 0.011],
      [0.014, 0, 0, 0.013],
    ],
    0.77,
    'hull',
    28,
  )
  form(
    b,
    ink,
    [
      [-0.034, 0.031, 0.036, 0.031],
      [-0.031, 0.036, 0.039, 0.031],
      [-0.022, 0.037, 0.042, 0.034],
      [-0.02, 0.033, 0.04, 0.032],
    ],
    0.674,
    'rubber',
  )
}
function hands(nodes, cer, warm, accent, g) {
  const s = side(g),
    a = nodes['hand' + s]
  orb(a, ink, [0.053, 0.051, 0.053], [0, 0, 0], null, 'rubber', 28)
  function shell(c, rows, t) {
    form(a, c, rows, 0.69, t, 32, 4).rotation.z = -PI / 2
  }
  shell(
    ink,
    [
      [0.006, 0.014, 0.02],
      [0.018, 0.017, 0.028],
      [0.039, 0.017, 0.038],
      [0.058, 0.015, 0.038],
      [0.073, 0.011, 0.035],
      [0.078, 0.006, 0.019],
    ],
    'rubber',
  )
  shell(
    cer,
    [
      [0.009, 0.009, 0.018, -0.008],
      [0.024, 0.012, 0.027, -0.009],
      [0.042, 0.012, 0.036, -0.009],
      [0.061, 0.01, 0.037, -0.009],
      [0.069, 0.008, 0.034, -0.007],
      [0.072, 0.003, 0.022, -0.007],
    ],
    'hull',
  )
  for (let i = 0; i < 2; i++) {
    orb(a, warm, [0.043, 0.013, 0.031], [0.04, -0.0105, g * (i ? 0.0175 : -0.017)], null, 'hull', 22)
  }
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 3; j++) {
      const k = digits[i] + '_0' + (j + 1) + s,
        f = nodes[k]
      const l = length[i][j],
        r = radius[i] * (1 - j * 0.066)
      orb(f, ink, [r * 1.9, r * 1.85, r * 1.9], [0, 0, 0], null, 'rubber', 16)
      const cap = j === 2
      let shape = [
        [0.003, r * 0.71, r * 0.75],
        [0.005, r * 0.967, r * 0.91],
        [l * 0.65, r, r * 0.947],
      ]
      if (cap) shape.push([l * 0.9, r * 0.86, r * 0.83], [l + 0.002, r * 0.59, r * 0.58], [l + 0.0037, 0, 0])
      else shape.push([l - 0.004, r * 0.86, r * 0.88], [l - 0.002, r * 0.66, r * 0.68])
      const object = form(f, i === 4 && j === 0 ? warm : cer, shape, 0.853, 'hull', 16, 2)
      object.rotation.z = -PI / 2
      if (cap) orb(f, warm, [l * 0.76, r * 0.52, r * 1.2], [l * 0.68, -r * 0.77, 0], null, 'hull', 12)
    }
  }
}
function build() {
  const nodes = Object.fromEntries(joints.map((k) => [k, group(null)]))
  trunk(nodes, ...palette)
  for (const g of both) {
    limbs(nodes, ...palette, g)
    boots(nodes, ...palette, g)
    hands(nodes, ...palette, g)
  }
  const packs = new Map()
  const pos = V(),
    nrm = V()
  for (const [index, k] of joints.entries()) {
    let bone = nodes[k]
    bone.updateMatrixWorld(true)
    bone.traverse((m) => {
      if (!m.isMesh) return
      const { geometry: g, material: mat } = m
      const n = mat.name
      if (!packs.has(n)) packs.set(n, { xyz: [], normal: [], index: [], colors: [], skin: [], weights: [] })
      const p = packs.get(n),
        offset = p.xyz.length / 3,
        normal = new T.Matrix3().getNormalMatrix(m.matrixWorld)
      const { position, normal: n0 } = g.attributes
      for (let j = 0; j < position.count; j++) {
        pos.fromBufferAttribute(position, j).applyMatrix4(m.matrixWorld)
        nrm.fromBufferAttribute(n0, j).applyNormalMatrix(normal)
        p.xyz.push(pos.x, pos.y, pos.z)
        p.normal.push(nrm.x, nrm.y, nrm.z)
        p.colors.push(mat.color.r, mat.color.g, mat.color.b)
        p.skin.push(index, 0, 0, 0)
        p.weights.push(1, 0, 0, 0)
      }
      if (g.index) for (let i of g.index.array) p.index.push(i + offset)
      else for (let j = 0; j < position.count; j++) p.index.push(j + offset)
    })
  }
  const table = { hull: [0.312, 0.124], paint: [0.237, 0.327], alloy: [0.31, 0.715], rubber: [0.54, 0.099] }
  return [...packs.entries()].map(([key, p]) => {
    const g = new T.BufferGeometry()
    for (const [id, attr, k] of [
      ['position', 'xyz', 3],
      ['normal', 'normal', 3],
      ['color', 'colors', 3],
      ['skinWeight', 'weights', 4],
    ])
      g.setAttribute(id, new T.Float32BufferAttribute(p[attr], k))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(p.skin, 4))
    g.setIndex(p.index)
    const [roughness, metalness] = table[key] ?? [0.34, 0.28]
    const material = new T.MeshStandardMaterial({ roughness, metalness, vertexColors: true })
    material.name = key
    return { g, material }
  })
}
export function shells() {
  return (panels ??= build())
}
export function performer(parent) {
  const root = new T.Group()
  parent.add(root)
  const frames = joints.map((k) => {
    let b = new T.Bone()
    b.name = k
    root.add(b)
    return b
  })
  const bones = new T.Skeleton(frames)
  const pieces = shells().map(({ g, material }) => {
    const m = new T.SkinnedMesh(g, material)
    m.frustumCulled = false
    m.castShadow = true
    m.receiveShadow = true
    m.bind(bones, new T.Matrix4())
    root.add(m)
    m.boundingSphere = new T.Sphere(V(), 50)
    return m
  })
  function pose(body) {
    root.visible = true
    for (let i = 0; i < joints.length; i++) {
      const b = frames[i],
        k = joints[i]
      b.position.copy(body.p[k])
      b.quaternion.copy(body.r[k])
      b.scale.setScalar(body.scale)
    }
    root.updateMatrixWorld(true)
    bones.update()
  }
  return { root, pose, pieces }
}
