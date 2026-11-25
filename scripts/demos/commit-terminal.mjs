// Level 4: run `git commit -m "first commit"` in the terminal, then show the new commit in the Graph.
import { Director, GRAPH_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(4)
  await d.startInTerminal()
  await d.typeCommand('git commit -m "first commit"')
  await d.page.locator('.graph-msg', { hasText: 'first commit' }).waitFor()
  await d.hold(1.8)                          // read the output
  d.cursor.visible = false
  await d.zoomTo(GRAPH_CAMERA, 1.2)          // pan over to the Graph: the new commit
  await d.hold(2.6)
}
