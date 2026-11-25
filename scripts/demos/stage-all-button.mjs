// Level 7: hover the Changes header and click Stage All (+) to stage every file at once.
import { Director, SCM_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(7)
  const header = d.page.locator('.pane-scm .side-section').filter({ hasText: /^Changes/ })
  const stageAll = header.locator('button[title="Stage All"]')

  await d.hold(1.0)                              // full view: where the panel is
  await d.zoomTo(SCM_CAMERA)                     // Source Control panel
  await d.hold(0.3)
  await d.moveTo(header, 1.0, { x: -40, y: 4 })  // hovering the header reveals its buttons
  await d.hold(0.8)
  await d.moveTo(stageAll, 0.6, { x: 2, y: 3 })
  await d.hold(0.4)
  await d.click()
  await d.page.locator('.pane-scm .side-section', { hasText: 'Staged Changes' }).waitFor()
  await d.moveBy(-60, 90)                        // off the rows, so the result is easy to read
  await d.hold(2.6)
}
