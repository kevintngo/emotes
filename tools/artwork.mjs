import { mkdir, writeFile } from 'node:fs/promises'
import { usePage, bundle } from './browser.mjs'
await mkdir('guide', { recursive: true })
const content = await bundle('web/posters.js')
await usePage(null, async (page) => {
  await page.addScriptTag({ content })
  const [atlas, sheet, props] = await page.evaluate(() => window.renderArt())
  await writeFile('web/thumbnails.jpg', Buffer.from(atlas, 'base64'))
  await writeFile('guide/props.jpg', Buffer.from(props, 'base64'))
  await writeFile('guide/emotes.jpg', Buffer.from(sheet, 'base64'))
})
