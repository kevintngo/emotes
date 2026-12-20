import { bundle, usePage } from './browser.mjs'
import { writeFile } from 'node:fs/promises'
const [dest, lo, hi, angles, counts, size] = process.argv.slice(2)
const shots = (counts || '0,1,2,3,4,5,6,7').split(',').map(Number)
const script = await bundle('web/review.js')
await usePage(null, async (page) => {
  await page.addScriptTag({ content: script })
  for (let yaw of (angles || '0').split(',').map(Number)) {
    const data = await page.evaluate((p) => window.mosaic(...p), [+lo, +hi, shots, yaw, +(size || 158)])
    await writeFile(dest + '-' + yaw + '.jpg', Buffer.from(data, 'base64'))
  }
})
