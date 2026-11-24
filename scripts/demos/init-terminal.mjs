// Level 1: click into the terminal and run `git init`.
import { Director, TERMINAL_PANEL_TOP, TERMINAL_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(1)
  // Make the terminal panel taller so a 16:9 crop holds only the terminal.
  await d.resizePanel(TERMINAL_PANEL_TOP)

  await d.hold(1.0)                          // full view: where the terminal is
  await d.zoomTo(TERMINAL_CAMERA)            // the terminal panel, nothing else
  await d.hold(0.3)
  await d.moveTo({ x: 470, y: 600 }, 1.0)    // click into the terminal to focus it
  await d.click()
  await d.moveBy(60, 50, 0.4)                // keep the cursor off the text being typed
  await d.hold(0.3)
  await d.type('git init')
  await d.hold(0.4)
  await d.press('Enter')
  await d.page.getByText('Initialized empty Git repository').waitFor()
  await d.hold(3.0)
}
