import { chromium } from 'playwright'
import { rolldown } from 'rolldown'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export async function bundle(input, format = 'iife') {
  const b = await rolldown({ input, platform: 'browser' })
  try {
    return (await b.generate({ format, minify: true, comments: { legal: false } })).output[0].code
  } finally {
    await b.close()
  }
}

export async function usePage(file, fn, w = 1280, h = 720) {
  const browser = await chromium.launch({
    headless: true,
    channel: process.env.EMOTES_BROWSER || 'chrome',
    args: [
      '--enable-webgl',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--no-first-run',
      '--disable-component-update',
      '--autoplay-policy=no-user-gesture-required',
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    ],
  })
  try {
    const page = await browser.newPage({ viewport: { width: w, height: h } })
    const errors = []
    page.on('pageerror', (e) => {
      console.error(e)
      errors.push(e)
    })
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('WebGLRenderer: Context Lost')) errors.push(m.text())
      if (m.type() !== 'warning') console.log(m.text().slice(0, 1700))
    })
    if (file) await page.goto(pathToFileURL(resolve(file)).href)
    const value = await fn(page)
    if (errors.length > 0) throw Error(String(errors[0]))
    return value
  } finally {
    await browser.close()
  }
}
