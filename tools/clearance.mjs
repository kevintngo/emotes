import { V, T } from '../body/math.js'
import { joints } from '../body/rig.js'
import { shells } from '../body/shell.js'

const cross = new T.Vector3(),
  axis = V(),
  edge = V(),
  cut = V(),
  offset = V()
function through(a, b, c, p, q) {
  const u = axis.subVectors(b, a),
    v = edge.subVectors(c, a)
  const d = cut.subVectors(q, p)
  const k = cross.crossVectors(d, v)
  const m = u.dot(k)
  if (Math.abs(m) < 1e-13) return false
  const h = offset.subVectors(p, a)
  const x = h.dot(k) / m
  if (x < 0 || x > 1) return false
  k.crossVectors(h, u)
  const y = d.dot(k) / m
  if (y < 0 || x + y > 1) return false
  const z = v.dot(k) / m
  return z >= 0 && z <= 1
}
function intersects(t1, t2) {
  const [a, b, c] = t1,
    [p, q, r] = t2
  return (
    through(a, b, c, p, q) ||
    through(a, b, c, q, r) ||
    through(a, b, c, r, p) ||
    through(p, q, r, a, b) ||
    through(p, q, r, b, c) ||
    through(p, q, r, c, a)
  )
}
function group(key) {
  let part = key.replace(/_[lr]$/, '')
  if (/thumb|index|middle|ring|pinky/.test(part)) part = 'palm'
  if (/ball/.test(part)) part = 'foot'
  if (['pelvis', 'spine_01', 'spine_02'].includes(part)) part = 'trunk'
  return [part, key.slice(-1)]
}
function compare(a, b, all) {
  const [u, l] = group(a),
    [v, r] = group(b)
  const hands = ['palm', 'hand', 'lowerarm', 'upperarm'],
    legs = ['thigh', 'calf', 'foot']
  const core = ['head', 'neck_01', 'trunk', 'spine_03']
  if (hands.includes(u) && hands.includes(v)) {
    if (l === r)
      return (
        ((u === 'palm' || u === 'hand') && v === 'upperarm') ||
        ((v === 'palm' || v === 'hand') && u === 'upperarm')
      )
    return true
  }
  if (legs.includes(u) && legs.includes(v)) return l !== r
  if (hands.includes(v)) return compare(b, a, all)
  if (hands.includes(u) && legs.includes(v)) return true
  if (hands.includes(u) && core.includes(v)) return !(u === 'upperarm' && v === 'spine_03' && !all)
  return false
}
function mesh(pieces) {
  const faces = joints.map(() => [])
  for (const { g } of pieces) {
    const idx = g.index.array,
      p = g.attributes.position,
      bones = g.attributes.skinIndex
    const vertices = Array.from({ length: p.count }, (_, i) => V().fromBufferAttribute(p, i))
    for (let i = 0; i < idx.length; i += 3) {
      const n = bones.getX(idx[i])
      faces[n].push([vertices[idx[i]], vertices[idx[i + 1]], vertices[idx[i + 2]]])
    }
  }
  return faces
}
function partition(faces, joint) {
  if (!faces.length) return null
  const box = new T.Box3()
  for (let f of faces) for (let v of f) box.expandByPoint(v)
  const ext = box.getSize(V()).multiplyScalar(0.5)
  const node = {
    p: box.getCenter(V()),
    extent: ext,
    s: ext.lengthSq(),
    v: V(),
    e: V(),
    joint,
    current: -1,
    world: null,
    children: null,
  }
  if (faces.length <= 6) {
    node.faces = faces
    node.world = faces.map((f) => f.map(() => V()))
    return node
  }
  const key = ext.x > ext.y && ext.x > ext.z ? 'x' : ext.z > ext.y ? 'z' : 'y'
  function center(a) {
    return a[0][key] + a[1][key] + a[2][key]
  }
  faces.sort((a, b) => center(a) - center(b))
  const m = faces.length >> 1
  node.children = [partition(faces.slice(0, m), joint), partition(faces.slice(m), joint)]
  return node
}
export function clearance(all = false, pieces = shells(), partner, filter) {
  const branches = mesh(pieces)
    .map((f, i) => partition(f, joints[i]))
    .filter(Boolean)
  const other =
    partner &&
    mesh(partner)
      .map((f, i) => partition(f, '+' + joints[i]))
      .filter(Boolean)
  const pairs = partner
    ? branches.flatMap((a) =>
        other.filter((b) => !filter || filter(a.joint, b.joint.slice(1))).map((b) => [a, b]),
      )
    : branches.flatMap((a, i) =>
        branches
          .slice(i + 1)
          .filter((b) => compare(a.joint, b.joint, all))
          .map((b) => [a, b]),
      )
  const xforms = Object.fromEntries(joints.map((k) => [k, new T.Matrix4()]))
  if (partner) for (const k of joints) xforms['+' + k] = new T.Matrix4()
  const anchor = partner && branches.length === 1 ? branches[0].joint : null
  const previous = new Map()
  const inverse = new T.Matrix4()
  const one = V(1, 1, 1)
  let n = 0
  function update(a) {
    if (a.current === n || (a.joint === anchor && a.current >= 0)) return
    const m = xforms[a.joint],
      x = m.elements
    a.current = n
    a.v.copy(a.p).applyMatrix4(m)
    const { x: l, y: d, z: w } = a.extent
    a.e.set(
      Math.abs(x[0]) * l + Math.abs(x[4]) * d + Math.abs(x[8]) * w,
      Math.abs(x[1]) * l + Math.abs(x[5]) * d + Math.abs(x[9]) * w,
      Math.abs(x[2]) * l + Math.abs(x[6]) * d + Math.abs(x[10]) * w,
    )
    if (!a.children) {
      for (let j = 0; j < a.faces.length; j++)
        for (let k = 0; k < 3; k++) a.world[j][k].copy(a.faces[j][k]).applyMatrix4(m)
    }
  }
  function hit(a, b) {
    update(a)
    update(b)
    if (
      Math.abs(a.v.x - b.v.x) > a.e.x + b.e.x ||
      Math.abs(a.v.y - b.v.y) > a.e.y + b.e.y ||
      Math.abs(a.v.z - b.v.z) > a.e.z + b.e.z
    )
      return false
    if (a.children && (a.s > b.s || !b.children)) return hit(a.children[0], b) || hit(a.children[1], b)
    if (b.children) return hit(a, b.children[0]) || hit(a, b.children[1])
    for (let i = 0; i < a.world.length; i++)
      for (let j = 0; j < b.world.length; j++) if (intersects(a.world[i], b.world[j])) return true
    return false
  }
  return (b, second, root, partnerRoot) => {
    n++
    for (let k of joints) {
      xforms[k].compose(b.p[k], b.r[k], one)
      if (root) xforms[k].premultiply(root)
      if (partner) xforms['+' + k].compose(second.p[k], second.r[k], one).premultiply(partnerRoot)
    }
    if (anchor) {
      inverse.copy(xforms[anchor]).invert()
      xforms[anchor].identity()
    }
    const touched = []
    for (const [u, v] of pairs) {
      if (anchor) {
        const matrix = xforms[v.joint].premultiply(inverse)
        let last = previous.get(v)
        if (!last) {
          last = { matrix: new T.Matrix4(), hit: false }
          previous.set(v, last)
        } else if (matrix.elements.every((x, i) => Math.abs(x - last.matrix.elements[i]) < 1e-12)) {
          if (last.hit) touched.push([u.joint, v.joint])
          continue
        }
        last.matrix.copy(matrix)
        last.hit = hit(u, v)
        if (last.hit) touched.push([u.joint, v.joint])
      } else if (hit(u, v)) touched.push([u.joint, v.joint])
    }
    return touched
  }
}
