// Toolkit for scripting demo clips. A demo drives the real app with Playwright and captures one
// screenshot per video frame, so timing is exact and every run gives the same result.
// The "camera" is the screenshot clip rect: zooming = tightening the clip. Frames are captured
// at 3x pixel density so zoomed-in views stay sharp.

export const FPS = 30
export const VIEWPORT = { width: 1280, height: 720 }
export const ASPECT = 16 / 9
/** The whole app, i.e. no zoom. */
export const FULL = { x: 0, y: 0, w: VIEWPORT.width, h: VIEWPORT.height }
/** Panel top for terminal demos: makes the terminal 250px tall, which fits a 16:9 crop exactly. */
export const TERMINAL_PANEL_TOP = 448
/** Camera framing exactly the terminal panel (after resizePanel(TERMINAL_PANEL_TOP)). */
export const TERMINAL_CAMERA = { x: 310, y: 448, w: 444 }
/** Camera framing the Source Control panel. */
export const SCM_CAMERA = { x: 10, y: 230, w: 448 }
/** Camera framing the bottom of Source Control plus the top of the Graph panel (new commits).
 *  Kept inside the sidebar column so the terminal panel never shows. */
export const GRAPH_CAMERA = { x: 10, y: 382, w: 298 }

const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const lerp = (a, b, t) => a + (b - a) * t

const OVERLAY_CSS = `
  #demo-cursor { position: fixed; left: 0; top: 0; width: 22px; height: 22px; z-index: 99999;
    pointer-events: none; transform-origin: 2px 2px; filter: drop-shadow(0 1px 2px rgba(0,0,0,.6)); }
  #demo-ripple { position: fixed; z-index: 99998; pointer-events: none; border-radius: 50%;
    border: 3px solid #ffd33d; box-sizing: border-box; opacity: 0; }
  #demo-highlight { position: fixed; z-index: 99997; pointer-events: none; border-radius: 4px;
    border: 2px solid #ffd33d; box-shadow: 0 0 0 3px rgba(255, 211, 61, .25); }
  /* Don't show the lesson's own demo media inside a recording. */
  .demo-help, .demo-row { display: none !important; }
`
const CURSOR_SVG = `<svg viewBox="0 0 22 22" width="22" height="22"><path d="M2 2 L2 18 L6.5 14 L9.5 20.5 L12.5 19 L9.6 12.8 L15.5 12.8 Z"
  fill="#fff" stroke="#000" stroke-width="1.3" stroke-linejoin="round"/></svg>`

export class Director {
  constructor(page, framesDir, outDir) {
    this.page = page
    this.framesDir = framesDir
    this.outDir = outDir
    this.n = 0
    this.camera = { ...FULL }
    this.cursor = { x: 760, y: 470, scale: 1, visible: true }
    this.ripple = null
  }

  // ---------- setup ----------

  /** Open a level by its number (as shown in the level menu), then add the cursor overlay. */
  async openLevel(n) {
    const { page } = this
    await page.waitForSelector('.level-btn')
    await page.click('.level-btn')
    await page.locator('.menu-item', { hasText: `${n}. ` }).first().click()
    await page.mouse.move(VIEWPORT.width - 2, VIEWPORT.height - 2)
    await page.waitForTimeout(800) // let the workspace settle
    await this.addOverlay()
  }

  /** Run a terminal command instantly, without recording it (for setting up a still). */
  async runCommand(line) {
    const { page } = this
    await page.click('.xterm')
    await page.keyboard.type(line)
    await page.keyboard.press('Enter')
    await page.mouse.move(VIEWPORT.width - 2, VIEWPORT.height - 2)
    await page.waitForTimeout(600)
  }

  /**
   * Save a still image to src/content/demos/NAME.png.
   * rect: {x, y, w, h} in viewport px. Options: highlight = a locator to outline in yellow.
   */
  async still(name, rect, { highlight } = {}) {
    const { page } = this
    await page.evaluate(() => {
      for (const id of ['demo-cursor', 'demo-ripple']) document.getElementById(id).style.display = 'none'
    })
    if (highlight) {
      const bb = await highlight.boundingBox()
      await page.evaluate(bb => {
        const h = document.createElement('div'); h.id = 'demo-highlight'
        Object.assign(h.style, { left: bb.x + 5 + 'px', top: bb.y + 'px', width: bb.width - 12 + 'px', height: bb.height + 'px' })
        document.body.appendChild(h)
      }, bb)
    }
    await page.screenshot({
      path: `${this.outDir}/${name}.png`,
      clip: { x: rect.x, y: rect.y, width: rect.w, height: rect.h },
      animations: 'disabled',
    })
    await page.evaluate(() => {
      document.getElementById('demo-highlight')?.remove()
      document.getElementById('demo-cursor').style.display = ''
    })
    this.stills = [...(this.stills ?? []), name]
  }

  /** Drag the terminal panel's top edge to y (viewport px). Do this before recording starts. */
  async resizePanel(y) {
    const { page } = this
    const bb = await page.locator('.sash.h').boundingBox()
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2)
    await page.mouse.down()
    await page.mouse.move(bb.x + bb.width / 2, y, { steps: 5 })
    await page.mouse.up()
    await page.mouse.move(VIEWPORT.width - 2, VIEWPORT.height - 2)
    await page.waitForTimeout(300)
  }

  async addOverlay() {
    await this.page.addStyleTag({ content: OVERLAY_CSS })
    await this.page.evaluate(svg => {
      const c = document.createElement('div'); c.id = 'demo-cursor'; c.innerHTML = svg
      const r = document.createElement('div'); r.id = 'demo-ripple'
      document.body.append(c, r)
    }, CURSOR_SVG)
  }

  // ---------- capture ----------

  async frame() {
    const { cursor, ripple, camera } = this
    await this.page.evaluate(({ cursor, ripple }) => {
      const c = document.getElementById('demo-cursor')
      c.style.display = cursor.visible ? '' : 'none'
      c.style.transform = `translate(${cursor.x - 2}px, ${cursor.y - 2}px) scale(${cursor.scale})`
      const r = document.getElementById('demo-ripple')
      if (!ripple) { r.style.opacity = '0'; return }
      const size = 10 + 50 * ripple.t
      Object.assign(r.style, { width: size + 'px', height: size + 'px', opacity: String(1 - ripple.t),
        left: ripple.x - size / 2 + 'px', top: ripple.y - size / 2 + 'px' })
    }, { cursor, ripple })
    await this.page.screenshot({
      path: `${this.framesDir}/${String(this.n++).padStart(5, '0')}.png`,
      clip: { x: camera.x, y: camera.y, width: camera.w, height: camera.h },
      animations: 'disabled',
    })
  }

  /** Keep recording without changing anything. */
  async hold(secs) {
    for (let i = 0; i < Math.round(secs * FPS); i++) await this.frame()
  }

  /** Animate over `secs`; fn receives eased progress 0..1 before each frame. */
  async tween(secs, fn) {
    const N = Math.max(1, Math.round(secs * FPS))
    for (let i = 1; i <= N; i++) { fn(easeInOut(i / N)); await this.frame() }
  }

  // ---------- camera ----------

  /** A 16:9 camera rect of the given width centred on (cx, cy), kept inside the viewport. */
  static rect(cx, cy, w) {
    const h = w / ASPECT
    const x = Math.min(Math.max(cx - w / 2, 0), VIEWPORT.width - w)
    const y = Math.min(Math.max(cy - h / 2, 0), VIEWPORT.height - h)
    return { x, y, w, h }
  }

  /** Smoothly zoom/pan the camera to `to` ({x, y, w}; height follows 16:9). */
  async zoomTo(to, secs = 1.4) {
    const from = { ...this.camera }
    const target = { x: to.x, y: to.y, w: to.w, h: to.w / ASPECT }
    // Interpolate scale geometrically so zoom speed feels constant.
    const samePosScale = Math.abs(from.w - target.w) < 0.5 // a pure pan
    await this.tween(secs, t => {
      const w = Math.exp(lerp(Math.log(from.w), Math.log(target.w), t))
      const k = samePosScale ? t : (from.w - w) / (from.w - target.w)
      this.camera = { x: lerp(from.x, target.x, k), y: lerp(from.y, target.y, k), w, h: w / ASPECT }
    })
    this.camera = target // land exactly, free of float drift
  }

  // ---------- cursor ----------

  /** Glide the cursor to a point, or to a locator (aimed slightly right of its centre). */
  async moveTo(target, secs = 1.0, offset = { x: 10, y: 4 }) {
    let pt = target
    if (typeof target.boundingBox === 'function') {
      const bb = await target.boundingBox()
      pt = { x: bb.x + bb.width / 2 + offset.x, y: bb.y + bb.height / 2 + offset.y }
    }
    const from = { x: this.cursor.x, y: this.cursor.y }
    await this.tween(secs, t => { this.cursor.x = lerp(from.x, pt.x, t); this.cursor.y = lerp(from.y, pt.y, t) })
    await this.page.mouse.move(pt.x, pt.y) // real mouse too, so :hover styles show
  }

  /** Nudge the cursor by (dx, dy), e.g. to move it off something it would cover. */
  async moveBy(dx, dy, secs = 0.5) {
    await this.moveTo({ x: this.cursor.x + dx, y: this.cursor.y + dy }, secs)
  }

  /** Click where the cursor is: press animation, ripple, and a real click. */
  async click() {
    const { x, y } = this.cursor
    await this.tween(0.12, t => { this.cursor.scale = lerp(1, 0.82, t) })
    const N = Math.round(0.55 * FPS)
    for (let i = 1; i <= N; i++) {
      this.ripple = { x, y, t: i / N }
      if (i === 3) { await this.page.mouse.down(); await this.page.mouse.up() }
      if (i <= 4) this.cursor.scale = lerp(0.82, 1, i / 4)
      await this.frame()
    }
    this.ripple = null
  }

  // ---------- keyboard ----------

  /** Type text into whatever has focus, at a readable pace (characters per second). */
  async type(text, cps = 9) {
    const per = Math.max(1, Math.round(FPS / cps))
    for (const ch of text) {
      await this.page.keyboard.type(ch)
      for (let i = 0; i < per; i++) await this.frame()
    }
  }

  async press(key) {
    await this.page.keyboard.press(key)
    await this.frame()
  }
}
