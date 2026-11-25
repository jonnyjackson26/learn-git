// Level 3: run `git add README.md` in the terminal, then show the result in Source Control
// (git add prints nothing, so the panel is where learners can see it worked).
import { Director, SCM_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(3)
  await d.startInTerminal()
  await d.typeCommand('git add README.md')
  await d.page.locator('.pane-scm', { hasText: 'Staged Changes' }).waitFor()
  await d.hold(1.2)
  d.cursor.visible = false
  await d.zoomTo(SCM_CAMERA, 1.2) // pan over to Source Control: README is staged
  await d.hold(2.6)
}
