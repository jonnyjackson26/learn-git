// Level 12: hover the staged secret-ingredient.txt and click Unstage (-); it drops back to U.
import { Director, SCM_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(12)
  const row = d.page.locator('.pane-scm .scm-row', { hasText: 'secret-ingredient.txt' })
  const unstage = row.locator('button[title="Unstage"]')

  await d.hold(1.0)                          // full view: where the panel is
  await d.zoomTo(SCM_CAMERA)                 // Source Control panel
  await d.hold(0.3)
  await d.moveTo(row, 1.0, { x: -60, y: 4 }) // hovering the row reveals its buttons
  await d.hold(0.8)
  await d.moveTo(unstage, 0.6, { x: 2, y: 3 })
  await d.hold(0.4)
  await d.click()
  await d.page.locator('.pane-scm .side-section', { hasText: 'Staged Changes' }).waitFor({ state: 'detached' })
  await d.moveBy(-60, 70)
  await d.hold(2.6)
}
