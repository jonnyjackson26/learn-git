// Level 4: run `git commit -m "first commit"` in the terminal, then show the new commit in the Graph.
import { Director, TERMINAL_PANEL_TOP, TERMINAL_CAMERA, GRAPH_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(4)
  // Make the terminal panel taller so a 16:9 crop holds only the terminal.
  await d.resizePanel(TERMINAL_PANEL_TOP)

  await d.hold(1.0)                          // full view: where the terminal is
  await d.zoomTo(TERMINAL_CAMERA)            // the terminal panel, nothing else
  await d.hold(0.3)
  await d.moveTo({ x: 470, y: 600 }, 1.0)    // click into the terminal to focus it
  await d.click()
  await d.moveBy(60, 50, 0.4)                // keep the cursor off the text being typed
  await d.hold(0.3)
  await d.type('git commit -m "first commit"', 12)
  await d.hold(0.4)
  await d.press('Enter')
  await d.page.locator('.graph-msg', { hasText: 'first commit' }).waitFor()
  await d.hold(1.8)                          // read the output
  d.cursor.visible = false
  await d.zoomTo(GRAPH_CAMERA, 1.2)          // pan over to the Graph: the new commit
  await d.hold(2.6)
}
