import { T, C } from './shape.js'

export function environment(r) {
  const env = new T.Scene()
  env.background = new T.Color(0.048, 0.063, 0.085)
  function silk(col, b, x, y, z, w, h, angle = 0) {
    const card = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: C(col).multiplyScalar(b), toneMapped: false, side: T.DoubleSide }),
    )
    card.position.set(x, y, z)
    card.lookAt(0, 0, 0)
    card.rotateZ(angle)
    env.add(card)
  }
  silk(0xffede1, 5.8, -3.5, 4, -4.2, 4.7, 5.6, 0.2)
  silk(0xf3f6ff, 7.1, 1, 5, 0.4, 3, 6)
  silk(0xc2e8ff, 12, 4.8, 2, 2.5, 1.1, 5.4)
  silk(0xd9f7ff, 4, -2.8, 1, 4.5, 2.5, 4)
  silk(0xffb775, 8, -5, 0.13, 1.4, 0.43, 4.6)
  silk(0xffdfb5, 2, 4, 0.17, -6.6, 2.1, 4)
  silk(0x8bbed7, 1.9, 3, -2, -5, 8, 1.5)
  silk(0xb1c6cb, 0.36, 0, -5, 0, 7, 7)
  const pmrem = new T.PMREMGenerator(r),
    tex = pmrem.fromScene(env, 0.028, 0.1, 24).texture
  pmrem.dispose()
  return tex
}
