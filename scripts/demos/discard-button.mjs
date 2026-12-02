// Level 10: hover menu.txt in Source Control and click Discard Changes; the M disappears.
// (The app asks "Discard changes?" in a browser popup; the recording accepts it off-camera.)
import { Director, SCM_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(10)
  const row = d.page.locator('.pane-scm .scm-row', { hasText: 'menu.txt' })
  const discard = row.locator('button[title="Discard Changes"]')

  await d.hold(1.0)                          // full view: where the panel is
  await d.zoomTo(SCM_CAMERA)                 // Source Control panel
  await d.hold(0.3)
  await d.moveTo(row, 1.0, { x: -40, y: 4 }) // hovering the row reveals its buttons
  await d.hold(0.8)
  await d.moveTo(discard, 0.6, { x: 2, y: 3 })
  await d.hold(0.4)
  await d.click()
  await d.page.getByText('No changes detected.').waitFor()
  await d.moveBy(-60, 70)
  await d.hold(2.6)
}
