// Level 8: open hours.txt, change Sunday's 8 PM to 6 PM, save with Ctrl+S, and hours.txt shows M.
import { Director, EXPLORER_CAMERA, EDITOR_CAMERA, SCM_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(8)
  const file = d.page.locator('.pane-files .tree-row', { hasText: 'hours.txt' })

  await d.hold(1.0)                          // full view
  await d.zoomTo(EXPLORER_CAMERA)            // the file list
  await d.hold(0.3)
  await d.moveTo(file, 1.0, { x: -40, y: 4 })
  await d.click()                            // open hours.txt in the editor
  const sunday = d.page.locator('.view-line', { hasText: 'Sunday' })
  await sunday.waitFor()
  await d.zoomTo(EDITOR_CAMERA, 1.2)         // the open file
  await d.hold(0.4)

  const eight = await d.textPoint(sunday, '8 PM')
  await d.moveTo({ x: eight.x + 4, y: eight.y + 2 }, 1.0)
  await d.hold(0.3)
  await d.click({ double: true })            // select the 8
  await d.hold(0.4)
  await d.type('6')
  await d.hold(0.6)
  await d.moveBy(80, 90, 0.5)                // off the text
  await d.key('Control+S', 'Ctrl + S')       // save
  await d.page.locator('.pane-scm .scm-row', { hasText: 'hours.txt' }).waitFor()
  await d.hold(0.4)
  d.cursor.visible = false
  await d.zoomTo(SCM_CAMERA, 1.2)            // hours.txt is now M (modified)
  await d.hold(2.6)
}
