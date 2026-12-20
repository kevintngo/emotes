import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { emotes } from '../motion/index.js'
import { once } from 'node:events'
import { demo } from './demo.mjs'
import { usePage } from './browser.mjs'

const folder = process.argv[2] || 'work/check'
await mkdir(folder, { recursive: true })
const server = demo()
try {
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  await usePage(null, async (page) => {
    await page.goto(url)
    await page.locator('select:enabled').waitFor({ timeout: 15000 })
    const selector = page.locator('#emote')
    const list = await selector.locator('option').evaluateAll((opts) => opts.map((p) => p.value))
    assert.deepEqual(
      list,
      emotes.map((e) => e.id),
    )
    assert.equal(await selector.inputValue(), 'QuickDraw')
    assert.equal(list[list.indexOf('QuickDraw') + 1], 'Shockwave')
    await page.waitForFunction(() => !!document.querySelector('canvas')?.width)
    await page.screenshot({ path: folder + '/three-demo.png' })
    for (const entry of list) await selector.selectOption(entry)
    await page.locator('#props').uncheck()
    await page.locator('#props').check()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: folder + '/three-demo-mobile.png' })
    console.log('Three.js demo loaded all', list.length, 'emotes')
  })
} finally {
  server.close()
  server.closeAllConnections()
}
