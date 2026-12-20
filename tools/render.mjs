import { bundle, usePage } from './browser.mjs'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, rmSync, mkdtempSync } from 'node:fs'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { original, encore } from '../web/film.js'

const args = process.argv.slice(2)
const first = args.includes('--original')
const { frames, duration } = first ? original : encore
const output = path.resolve(args[0] || (first ? 'Emotes-Reactions.mp4' : 'Emotes-Encore.mp4'))
const width = Number(args[1] || 1920)
const samples = Number(args[2] || 3)
const height = (width * 9) / 16
const scale = Number(args[3] || 1)
const silent = args.includes('--silent')
const title = !args.includes('--clean')
const plain = args.includes('--plain')
const music = path.resolve(args.find((a) => a.startsWith('--music='))?.slice(8) ?? 'score.wav')
if (
  !output.match(/\.mp4$/i) ||
  !Number.isInteger(width) ||
  width % 32 ||
  width < 480 ||
  width > 3840 ||
  ![1, 3, 5].includes(samples) ||
  scale < 1 ||
  scale > 2 ||
  !Number.isInteger(height * scale)
)
  throw Error('Use file.mp4 width samples scale')
if (!silent && !existsSync(music)) throw Error('Supply --music=/path/to/score.wav or use --silent')
if (existsSync(output) && !args.includes('--replace'))
  throw Error('File exists. Choose a new path or use --replace.')
const dir = mkdtempSync(path.join(tmpdir(), 'emotes-'))
const take = path.join(dir, 'one.mp4')
const executable = args.find((arg) => arg.startsWith('--ffmpeg='))?.slice(9) || process.env.FFMPEG || 'ffmpeg'
const exec = (opts, input = false) => {
  const p = spawn(executable, ['-hide_banner', '-v', 'error', '-nostdin', ...opts], {
    stdio: [input ? 'pipe' : 'ignore', 'inherit', 'inherit'],
  })
  const done = once(p, 'close').then(([code]) => {
    if (code !== 0) throw Error('FFmpeg returned ' + code)
  })
  done.catch(() => {})
  if (input) p.stdin.on('error', () => {})
  return { p, done }
}
const code = await bundle('web/capture.js')
const t0 = performance.now()
try {
  const { p, done } = exec(
    [
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-framerate',
      '60',
      '-i',
      'pipe:0',
      '-an',
      '-vf',
      'scale=' +
        width +
        ':' +
        height +
        ':flags=lanczos+accurate_rnd+full_chroma_int:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
      '-c:v',
      'libx264',
      '-threads',
      '6',
      '-crf',
      width < 1280 ? '17' : '14',
      '-preset',
      'fast',
      '-color_range',
      'tv',
      '-color_trc',
      'bt709',
      '-color_primaries',
      'bt709',
      '-colorspace',
      'bt709',
      '-video_track_timescale',
      '60000',
      take,
    ],
    true,
  )

  let frame = 0,
    attempt = 0
  const total = frames
  try {
    while (frame < total) {
      try {
        await usePage(null, async (page) => {
          await page.addScriptTag({ content: code })
          await page.evaluate(([w, h, a]) => stage(w, h, true, a), [width * scale, height * scale, first])

          while (frame < total) {
            const data = await page.evaluate(
              ([t, n, labels, simple]) => window.exposure(t, n, labels, simple),
              [frame / 60, samples, title, plain],
            )
            const bytes = Buffer.from(data, 'base64')
            if (bytes.length < width * height * 0.015) throw Error('Empty frame ' + frame)
            if (!p.stdin.write(bytes)) await Promise.race([once(p.stdin, 'drain'), done])
            frame++
            if (frame % 90 === 0)
              console.log(frame, '/', total, ((performance.now() - t0) / 1000).toFixed(1) + 's')
          }
        })
      } catch (err) {
        if (!/context|empty frame|crash|target page|closed/i.test(String(err)) || ++attempt > 4) throw err
        console.warn('Restarting graphics at frame', frame)
      }
    }
  } finally {
    p.stdin.end()
  }
  await done
  mkdirSync(path.dirname(output), { recursive: true })
  await exec([
    '-y',
    '-i',
    take,
    ...(silent ? [] : ['-i', music]),
    '-map',
    '0:v:0',
    '-c:v',
    'copy',
    ...(silent ? ['-an'] : ['-map', '1:a:0', '-c:a', 'aac', '-b:a', '256k']),
    '-t',
    String(duration),
    '-movflags',
    '+faststart',
    '-metadata',
    first ? 'title=Emotes · Reactions' : 'title=Emotes · Encore',
    output,
  ]).done
  console.log('Exported', output, 'in', Math.round((performance.now() - t0) / 1000) + 's')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
