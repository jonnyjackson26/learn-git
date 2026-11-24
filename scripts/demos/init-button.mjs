// Level 1: click "Initialize Repository" in the Source Control panel.
import { Director } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(1)
  const button = d.page.locator('.pane-scm .btn', { hasText: 'Initialize Repository' })

  await d.hold(1.0)                          // full view: where the panel is
  await d.zoomTo({ x: 10, y: 196, w: 448 })  // Source Control panel
  await d.hold(0.3)
  await d.moveTo(button, 1.1)
  await d.hold(0.5)
  await d.click()
  await button.waitFor({ state: 'detached' })
  await d.moveBy(30, 105)                    // out of the way of the new panel contents
  await d.hold(2.6)
}
