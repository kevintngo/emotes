import { studio } from './studio.js'
import { clips } from '../motion/index.js'
const c = document.createElement('canvas')
const scene = studio(c)
window.mosaic = (l, r, points, angle = 0, width = 180) => {
  const out = document.createElement('canvas')
  const h = Math.round(width * 1.28)
  scene.resize(width * 2, h * 2)
  out.width = points.length * width
  out.height = h * (r - l)
  const ctx = out.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  for (let i = l; i < r; i++) {
    const clip = clips[i]
    for (let j = 0; j < points.length; j++) {
      let f = points[j] < 0 ? clip.hit : points[j]
      scene.draw([{ pose: clip.sample(f), yaw: ((angle + clip.yaw) * Math.PI) / 180 }], 2.67)
      ctx.drawImage(c, j * width, (i - l) * h, width, h)
      ctx.fillStyle = '#fcfbf5'
      ctx.font = '12px sans-serif'
      ctx.fillText((j ? '' : clip.label + '  ') + f, j * width + 7, (i - l + 1) * h - 7)
    }
  }
  return out.toDataURL('image/jpeg', 0.96).split(',')[1]
}
