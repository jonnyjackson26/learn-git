// Level 8: `git add .` stages every changed file at once; then show both staged in Source Control.
import { Director, SCM_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(8)
  await d.startInTerminal()
  await d.typeCommand('git add .')
  await d.page.locator('.pane-scm .side-section', { hasText: 'Staged Changes' }).waitFor()
  await d.hold(1.2)
  d.cursor.visible = false
  await d.zoomTo(SCM_CAMERA, 1.2)            // both files are now staged
  await d.hold(2.6)
}
