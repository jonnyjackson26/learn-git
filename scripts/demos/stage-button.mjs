// Level 3: hover README.md in Source Control, then click its + (Stage) button.
import { Director, SCM_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(3)
  const row = d.page.locator('.pane-scm .scm-row', { hasText: 'README.md' })
  const stage = row.locator('button[title="Stage"]')

  await d.hold(1.0)                          // full view: where the panel is
  await d.zoomTo(SCM_CAMERA)                 // Source Control panel
  await d.hold(0.3)
  await d.moveTo(row, 1.0, { x: -40, y: 4 }) // hovering the row reveals its buttons
  await d.hold(0.8)
  await d.moveTo(stage, 0.6, { x: 2, y: 3 })
  await d.hold(0.4)
  await d.click()
  await d.page.locator('.pane-scm', { hasText: 'Staged Changes' }).waitFor()
  await d.moveBy(-60, 70)                    // off the rows, so the result is easy to read
  await d.hold(2.6)
}
