// Level 10: `git restore menu.txt` throws away the unwanted edit; the M disappears from Source Control.
import { Director, SCM_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(10)
  await d.startInTerminal()
  await d.typeCommand('git restore menu.txt')
  await d.page.getByText('No changes detected.').waitFor()
  await d.hold(1.2)
  d.cursor.visible = false
  await d.zoomTo(SCM_CAMERA, 1.2)            // menu.txt is no longer modified
  await d.hold(2.6)
}
