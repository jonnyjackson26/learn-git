// Records the demo clips in scripts/demos/*.mjs to src/content/demos/NAME.mp4.
//   npm run demos              -> record every demo
//   npm run demos init-button  -> record only the named demo(s)
//   npm run promo [names]      -> record the marketing videos in scripts/promo/*.mjs to promo/ (1080p, gitignored)
// Needs ffmpeg on PATH. First time only: npx playwright install chromium
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Director, FPS, VIEWPORT } from './demos/lib.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const promo = process.argv.includes('--promo')
const demosDir = join(root, 'scripts', promo ? 'promo' : 'demos')
const outDir = promo ? join(root, 'promo') : join(root, 'src', 'content', 'demos')
const [OUT_W, OUT_H] = promo ? [1920, 1080] : [960, 540]
mkdirSync(outDir, { recursive: true })

const all = readdirSync(demosDir).filter(f => f.endsWith('.mjs') && f !== 'lib.mjs' && !f.startsWith('_')).map(f => f.slice(0, -4))
const wanted = process.argv.slice(2).filter(a => a !== '--promo')
const unknown = wanted.filter(n => !all.includes(n))
if (unknown.length) {
  console.error(`Unknown demo(s): ${unknown.join(', ')}\nAvailable: ${all.join(', ')}`)
  process.exit(1)
}
if (spawnSync('ffmpeg', ['-version']).status !== 0) {
  console.error('ffmpeg was not found on PATH.')
  process.exit(1)
}

const server = await createServer({ root, logLevel: 'error', server: { port: 0 } })
await server.listen()
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch()
let failed = false

try {
  for (const name of wanted.length ? wanted : all) {
    const framesDir = mkdtempSync(join(tmpdir(), `demo-${name}-`))
    // Fresh context = empty IndexedDB/localStorage, so every demo starts from a clean app.
    const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 3 })
    const page = await context.newPage()
    try {
      process.stdout.write(`${name}: recording... `)
      await page.goto(url)
      const d = new Director(page, framesDir, outDir)
      const run = (await import(pathToFileURL(join(demosDir, `${name}.mjs`)).href)).default
      await run(d)
      if (d.stills) process.stdout.write(`stills: ${d.stills.map(s => s + '.png').join(', ')}. `)
      if (d.n === 0) { console.log(); continue } // stills only, no video
      const secs = d.n / FPS
      process.stdout.write(`${d.n} frames (${secs.toFixed(1)}s), encoding... `)
      const out = join(outDir, `${name}.mp4`)
      const r = spawnSync('ffmpeg', [
        '-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', join(framesDir, '%05d.png'),
        '-vf', `scale=${OUT_W}:${OUT_H}:flags=lanczos,${d.noFade ? '' : `fade=t=in:st=0:d=0.25,fade=t=out:st=${(secs - 0.35).toFixed(2)}:d=0.35,`}format=yuv420p`,
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-tune', 'animation', '-movflags', '+faststart', '-an', out,
      ], { stdio: ['ignore', 'inherit', 'inherit'] })
      if (r.status !== 0) throw new Error('ffmpeg failed')
      console.log(`-> ${out}`)
      if (promo && d.gif) { // a small looping GIF too, e.g. for the README
        const gif = join(outDir, `${name}.gif`)
        const g = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', out, '-vf',
          'fps=12,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', gif],
          { stdio: ['ignore', 'inherit', 'inherit'] })
        if (g.status !== 0) throw new Error('gif failed')
        console.log(`   -> ${gif}`)
      }
    } catch (e) {
      failed = true
      console.log('FAILED')
      console.error(e)
    } finally {
      await context.close()
      rmSync(framesDir, { recursive: true, force: true })
    }
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
