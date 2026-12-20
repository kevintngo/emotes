import { readFile, writeFile } from 'node:fs/promises'
import { bundle } from './browser.mjs'
const text = (name) => readFile(name, 'utf8')
const file = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'Emotes.html'
const script = await bundle('web/player.js')
const sprite = 'data:image/jpeg;base64,' + (await readFile('web/thumbnails.jpg')).toString('base64')
const css = (await text('web/player.css')).replace('{{sprite}}', () => sprite)
const notice = ((await text('LICENSE')) + '\n' + (await text('THIRD_PARTY.txt')))
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
const html = (await text('web/player.html'))
  .replace('<body>', process.argv.includes('--encore') ? '<body data-start="Encore">' : '<body>')
  .replace('{{css}}', () => css)
  .replace('{{notice}}', () => notice)
  .replace('{{script}}', () => script.replaceAll(/<\/script/gi, '<\\/script'))
await writeFile(file, html)
console.log(file, (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MB')
