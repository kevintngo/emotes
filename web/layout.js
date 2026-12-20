import { clips } from '../motion/index.js'
import { deg, PI } from '../body/math.js'

export const slots = [0.19, 0.5, 0.81]
export function place(indices, t, yaw = 0, h = 2.62, aspect = 16 / 9) {
  const third = h * aspect * 0.31
  return indices.map((index, i) => {
    const clip = clips[index]
    return {
      id: clip.id,
      pose: clip.sample(t),
      yaw: clip.yaw * deg + yaw,
      z: indices.length === 1 ? 0 : (1 - i) * third,
    }
  })
}
export function pair(indices, time, yaw = 0) {
  return indices.map((index, i) => {
    const clip = clips[index],
      sign = i === 0 ? 1 : -1,
      angle = (sign * PI) / 2 + yaw
    const offset = clip.spacing * 0.5 * sign
    return {
      id: clip.id,
      pose: clip.sample(time),
      yaw: angle,
      z: Math.cos(yaw) * offset,
      x: Math.sin(yaw) * offset,
    }
  })
}
