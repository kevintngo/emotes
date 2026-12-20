import { usePage } from './browser.mjs'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { emotes } from '../motion/index.js'

const folder = process.argv[2] || 'work/check'
const src = process.argv[3] || 'Emotes.html'
await mkdir(folder, { recursive: true })

await usePage(
  src,
  async (page) => {
    const offline = []
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) offline.push(r.url())
    })
    const click = (id) => page.locator('#' + id).click({ timeout: 3500 })
    const press = (k) => page.keyboard.press(k)
    const labels = () => page.locator('#labels').locator('button,span').allTextContents()
    const attr = (id, key) => page.locator('#' + id).getAttribute(key)
    const shot = async (name) => {
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
      )
      await page.screenshot({ path: folder + '/' + name + '.png' })
    }
    const seek = async (f) =>
      page.locator('#seek').evaluate((node, k) => {
        node.value = k
        node.dispatchEvent(new Event('input', { bubbles: true }))
      }, f)
    const download = async (names) => {
      const result = page.waitForEvent('download', { timeout: 4500 })
      await click('save')
      const d = await result
      assert.match(d.suggestedFilename(), /\.glb$/)
      const file = await readFile(await d.path())
      const gltf = await new GLTFLoader().parseAsync(
        file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
        '',
      )
      assert.deepEqual(
        gltf.animations.map((c) => c.name),
        names,
      )
      await d.delete()
    }
    assert.deepEqual(
      await labels(),
      emotes.slice(0, 3).map((e) => e.label),
    )
    await seek(49)
    await shot('lineup')
    assert.equal(await attr('props', 'aria-pressed'), 'true')
    await click('props')
    assert.equal(await attr('props', 'aria-pressed'), 'false')
    await shot('plain')
    assert.equal(await page.locator('#seek').inputValue(), '49')
    await press('p')
    assert.equal(await attr('props', 'aria-pressed'), 'true')
    await press('.')
    assert.equal(await page.locator('#seek').inputValue(), '50')
    await download(emotes.slice(0, 3).map((e) => e.id))
    await click('next')
    assert.deepEqual(
      await labels(),
      emotes.slice(3, 6).map((e) => e.label),
    )
    await press('2')
    assert.deepEqual(await labels(), ['Louder'])
    await seek(66)
    await download(['Louder'])
    await click('repeat')
    assert.equal(await attr('repeat', 'aria-pressed'), 'true')
    await click('speed')
    assert.equal(await page.locator('#speed').innerText(), '0.75×')
    await click('browse')
    await shot('catalog')
    const cards = page.locator('.card')
    assert.equal(await cards.count(), emotes.length)
    for (let j = 0; j < emotes.length; j++) {
      if (j) await click('browse')
      await cards.nth(j).click()
      assert.deepEqual(await labels(), [emotes[j].label])
      await seek(emotes[j].hit)
      assert.equal(await attr('seek', 'max'), String(emotes[j].frames))
    }
    await click('browse')
    await cards.nth(emotes.findIndex((e) => e.id === 'QuickDraw')).click()
    await seek(90)
    assert.deepEqual(await labels(), ['Quick Draw'])
    await shot('quick-draw')
    await press('ArrowRight')
    await seek(78)
    assert.deepEqual(await labels(), ['Shockwave'])
    await shot('pair')
    await download(['ShockwaveA', 'ShockwaveB'])
    await press('ArrowLeft')
    assert.deepEqual(await labels(), ['Quick Draw'])
    await press('v')
    await click('next')
    assert.deepEqual(await labels(), ['Shockwave'])
    await press('h')
    assert(await page.locator('header').isHidden())
    await press('h')
    await page.mouse.move(620, 420)
    await page.mouse.down()
    await page.mouse.move(850, 459, { steps: 7 })
    await page.mouse.up()
    assert(await page.locator('#reset').isVisible())
    await press('r')
    assert(await page.locator('#reset').isHidden())
    await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    assert.deepEqual(await labels(), ['Match Point'])
    await seek(50)
    await shot('mobile')
    await click('browse')
    await cards.nth(emotes.findIndex((e) => e.id === 'QuickDraw')).click()
    await seek(90)
    assert.deepEqual(await labels(), ['Quick Draw'])
    await shot('mobile-pair')
    await press('b')
    await shot('mobile-picker')
    await press('Escape')
    for (const [hash, visible] of [
      ['Encore', 'Full Send'],
      ['PhotoOp', 'Photo Op'],
      ['HighFlyers', 'High Flyers'],
    ]) {
      await page.evaluate((k) => {
        location.hash = k
      }, hash)
      await page.waitForFunction((label) => document.querySelector('#labels')?.textContent === label, visible)
      assert.deepEqual(await labels(), [visible])
    }
    await seek(96)
    await download(['HighFlyersA', 'HighFlyersB'])
    await shot('mobile-high-five')
    assert.equal(await page.locator('#error').isVisible(), false)
    assert.equal(offline.length, 0)
    console.log('Offline controls, all selections, four GLB exports and narrow layout checked')
  },
  1440,
  900,
)
