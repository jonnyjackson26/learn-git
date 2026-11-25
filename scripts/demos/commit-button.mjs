// Level 4: type a message in Source Control and click Commit; the commit appears in the Graph.
import { Director, SCM_CAMERA, GRAPH_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(4)
  const message = d.page.locator('.pane-scm textarea')
  const commit = d.page.locator('.pane-scm .btn.full', { hasText: 'Commit' })

  await d.hold(1.0)                          // full view: where the panel is
  await d.zoomTo(SCM_CAMERA)                 // Source Control panel
  await d.hold(0.3)
  await d.moveTo(message, 1.0, { x: 40, y: 6 })
  await d.click()
  await d.hold(0.3)
  await d.type('first commit')
  await d.hold(0.5)
  await d.moveTo(commit, 0.7)
  await d.hold(0.4)
  await d.click()
  await d.page.locator('.graph-msg', { hasText: 'first commit' }).waitFor()
  await d.hold(0.6)
  d.cursor.visible = false
  await d.zoomTo(GRAPH_CAMERA, 1.0)          // the new commit in the Graph
  await d.hold(2.6)
}
