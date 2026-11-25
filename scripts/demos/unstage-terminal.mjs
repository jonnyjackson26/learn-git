// Level 11: `git restore --staged` moves secret-ingredient.txt back out of staging (A -> U).
import { Director, SCM_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(11)
  await d.startInTerminal()
  await d.typeCommand('git restore --staged secret-ingredient.txt', 14)
  await d.page.locator('.pane-scm .side-section', { hasText: 'Staged Changes' }).waitFor({ state: 'detached' })
  await d.hold(1.2)
  d.cursor.visible = false
  await d.zoomTo(SCM_CAMERA, 1.2)            // back under Changes, untracked
  await d.hold(2.6)
}
