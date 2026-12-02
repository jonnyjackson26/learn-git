// Renders the link-preview card (scripts/og/card.html) to public/og-image.png at 1200x630.
//   npm run og
// The screenshot in the card is scripts/og/screenshot.png (1920x1080). To refresh it after a UI change:
//   npm run promo branching
//   ffmpeg -sseof -1 -i promo/branching.mp4 -frames:v 1 -y scripts/og/screenshot.png
import { chromium } from 'playwright'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(here, '..', '..', 'public', 'og-image.png')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.goto(pathToFileURL(join(here, 'card.html')).href)
await page.waitForLoadState('load')
await page.screenshot({ path: out })
await browser.close()
console.log('wrote ' + out)
