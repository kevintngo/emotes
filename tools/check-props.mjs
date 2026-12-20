import { bundle, usePage } from './browser.mjs'
import { resolve } from 'node:path'
const code = await bundle('tools/verify-props.js', 'es')
const root = 'http://127.0.0.1/'
await usePage(null, async (page) => {
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (url === root) return route.fulfill({ contentType: 'text/html', body: '<title>Props</title>' })
    for (const file of ['Emotes.glb', 'Props.glb', 'catalog.json']) {
      if (url === root + 'pack/' + file) return route.fulfill({ path: resolve('pack', file) })
    }
    return route.abort()
  })
  await page.goto(root)
  await page.addScriptTag({ type: 'module', content: code })
  await page.waitForFunction(() => !!window.checkProps)
  const data = await page.evaluate(() => window.checkProps())
  console.log(
    data.count,
    'prop meshes checked in Three.js',
    data.poses,
    'samples. Maximum vertex difference',
    data.vertexError,
    'maximum matrix difference',
    data.worst,
  )
})
