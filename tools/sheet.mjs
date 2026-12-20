import { usePage, bundle } from './browser.mjs'
import { writeFile } from 'node:fs/promises'
const [file, width, sets] = process.argv.slice(2)
const content = await bundle('web/capture.js')
await usePage(null, async (page) => {
  await page.addScriptTag({ content })
  const bytes = await page.evaluate(([sets, w]) => window.sheet(sets, w), [JSON.parse(sets), +width])
  await writeFile(file, Buffer.from(bytes, 'base64'))
})
