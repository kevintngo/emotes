import { T, TAU, sin, cos } from './math.js'

const n = 256
const fields = new Map(),
  materials = new Map()
const clamp = (x) => Math.max(0, Math.min(1, x))
const fade = (x) => x * x * (3 - 2 * x)
const byte = (x) => Math.round(255 * clamp(x))
const kinds = {
  felt: [0.9, 0.0, 0.36],
  hide: [0.68, 0.0, 0.52],
  twill: [0.72, 0.0, 0.27],
  knit: [0.94, 0.0, 0.51],
  satin: [0.45, 0.02, 0.29],
  brushed: [0.43, 0.82, 0.14],
}
function grain(seed) {
  let k = seed | 0
  return () => {
    k ^= k << 13
    k ^= k >>> 17
    k ^= k << 5
    return (k >>> 0) / 2147483648 - 1
  }
}
function field(rand, w, h = w) {
  const a = Float32Array.from({ length: w * h }, rand)
  return (u, v) => {
    u *= w
    v *= h
    const x = Math.floor(u),
      y = Math.floor(v)
    const A = (x + w) % w,
      B = (x + w + 1) % w,
      C = ((y + h) % h) * w,
      D = ((y + h + 1) % h) * w
    const s = fade(u - x),
      t = fade(v - y)
    return (a[C + A] * (1 - s) + a[C + B] * s) * (1 - t) + (a[D + A] * (1 - s) + a[D + B] * s) * t
  }
}
function finish(name, data, color = false) {
  const t = new T.DataTexture(data, n, n, T.RGBAFormat, T.UnsignedByteType)
  t.name = name
  t.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}
function texture(kind) {
  if (fields.has(kind)) return fields.get(kind)
  const rand = grain(873343 + Object.keys(kinds).indexOf(kind) * 13)
  const large = field(rand, 5),
    dust = field(rand, 15),
    small = field(rand, 42),
    nap = field(rand, 105),
    streak = field(rand, 17, 118)
  const z = new Float32Array(n * n),
    albedo = new Uint8Array(z.length * 4),
    bump = new Uint8Array(z.length * 4),
    grit = new Uint8Array(z.length * 4)
  const [roughness, , scale] = kinds[kind]
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = x + y * n,
        u = x / n,
        v = y / n
      const a = large(u, v),
        b = dust(u, v),
        c = small(u, v),
        d = nap(u, v),
        e = rand(),
        line = streak(u, v)
      let l, h, r
      if (kind === 'hide') {
        const grain = small(u + 0.012 * b, v + 0.012 * a) * 0.74 + 0.24 * d + 0.1 * line
        const furrow = Math.pow(Math.max(0, 1 - 3.8 * Math.abs(grain)), 3)
        const pore = Math.max(0, -d - 0.53) * Math.max(0, -e)
        h = 0.28 * a + 0.18 * b + 0.11 * c + 0.06 * d + 0.08 * e - 0.39 * furrow - 0.6 * pore
        l = 0.887 + 0.07 * a + 0.054 * b + 0.053 * c + 0.043 * e - 0.11 * furrow - 0.4 * pore
        r = roughness - 0.12 * a + 0.06 * b - 0.08 * d + 0.09 * furrow
      } else if (kind === 'felt') {
        const fiber = streak(u, v + 0.004 * b) * 0.42 + e * 0.58
        h = 0.22 * a + 0.16 * b + 0.17 * c + 0.26 * d + 0.42 * fiber
        l = 0.905 + 0.046 * a + 0.042 * b + 0.04 * c + 0.056 * d + 0.109 * fiber
        r = roughness - 0.058 * c + 0.042 * e + 0.028 * d
      } else if (kind === 'brushed') {
        h = 0.035 * a + 0.55 * line + 0.18 * e
        l = 0.954 + 0.018 * a + 0.04 * line + 0.025 * e
        r = roughness - 0.049 * b - 0.082 * line + 0.029 * e
      } else {
        const rib = kind === 'knit',
          silk = kind === 'satin'
        const warp = TAU * ((rib ? 32 : 48) * u + 0.046 * b + 0.014 * d)
        const weft = TAU * ((rib ? 45 : 64) * v + 0.042 * a + 0.012 * c)
        const wave = cos(warp - 0.53 * sin(weft)) * 0.56 + cos(weft + 0.54 * sin(warp)) * 0.44
        const twill = sin((warp + weft) * 0.5)
        h = (rib ? 0.57 : 0.32) * wave + 0.17 * twill + 0.071 * b + (rib ? 0.21 : 0.082) * e + 0.08 * c
        l = 0.91 + 0.038 * a + 0.022 * b + 0.087 * wave + 0.058 * twill + (rib ? 0.094 : 0.031) * e
        r = roughness - 0.068 * wave - 0.039 * a + 0.035 * e - (silk ? 0.05 * twill : 0)
      }
      z[i] = h
      albedo.set([byte(l + 0.01 * a), byte(l), byte(l - 0.013 * a), 255], i * 4)
      grit.set([255, byte(r), 255, 255], i * 4)
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      const dx = (z[y * n + ((x + n - 1) % n)] - z[y * n + ((x + 1) % n)]) * scale
      const dy = (z[((y + n - 1) % n) * n + x] - z[((y + 1) % n) * n + x]) * scale
      const d = 0.5 / Math.hypot(dx, dy, 1)
      bump.set([byte(0.5 + dx * d), byte(0.5 + dy * d), byte(0.5 + d), 255], i * 4)
    }
  const t = {
    map: finish(kind + ' dye', albedo, true),
    normalMap: finish(kind + ' relief', bump),
    roughnessMap: finish(kind + ' grain', grit),
  }
  fields.set(kind, t)
  return t
}
export function fabric(kind, color) {
  const name = kind + ' ' + color.toString(16).padStart(6, '0')
  if (materials.has(name)) return materials.get(name)
  const mat = new T.MeshStandardMaterial({
    name,
    color,
    roughness: 1,
    metalness: kinds[kind][1],
    ...texture(kind),
    side: T.DoubleSide,
    vertexColors: true,
  })
  materials.set(name, mat)
  return mat
}
export function solid(color, metalness = 0.15, roughness = 0.42) {
  const name = [color, metalness, roughness].join('-')
  if (!materials.has(name))
    materials.set(
      name,
      new T.MeshStandardMaterial({
        name: 'Trim ' + color.toString(16).padStart(6, '0'),
        color,
        roughness,
        metalness,
        side: T.DoubleSide,
        vertexColors: true,
      }),
    )
  return materials.get(name)
}
