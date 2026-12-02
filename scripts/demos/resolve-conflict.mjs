// Level 21: after `git merge price-update` conflicts, open menu.txt, keep the $16 line by deleting
// the conflict markers and the $15 line, then save.
import { Director, EXPLORER_CAMERA, EDITOR_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(21)
  await d.runCommand('git merge price-update') // set up the conflict (not filmed)
  const file = d.page.locator('.pane-files .tree-row', { hasText: 'menu.txt' })
  const line = text => d.page.locator('.view-line').filter({ hasText: text })
  // A Monaco line element starts exactly at the text's left edge.
  const lineStart = async text => { const b = await line(text).boundingBox(); return { x: b.x + 1, y: b.y + b.height / 2 } }

  await d.hold(1.0)                          // full view
  await d.zoomTo(EXPLORER_CAMERA)
  await d.hold(0.3)
  await d.moveTo(file, 1.0, { x: -40, y: 4 })
  await d.click()                            // open menu.txt
  await line('<<<<<<<').waitFor()
  await d.zoomTo(EDITOR_CAMERA, 1.2)
  await d.hold(1.5)                          // a moment to see the conflict

  // Select from the "<<<<<<< main" line down to the start of the $16 line, and delete it:
  // that removes the first marker, the $15 version and the ======= marker.
  await d.drag(await lineStart('<<<<<<<'), await lineStart(/Margherita.*\$16/))
  await d.hold(0.5)
  await d.key('Backspace')
  await d.hold(0.6)

  // Then the closing ">>>>>>> price-update" marker line.
  const closing = await lineStart('>>>>>>>')
  const next = await lineStart('Pepperoni')
  await d.drag(closing, next, 0.6)
  await d.hold(0.4)
  await d.key('Backspace')
  await d.hold(0.6)
  await d.moveBy(120, 100, 0.5)              // off the text
  await d.key('Control+S', 'Ctrl + S')       // save
  await d.hold(2.6)
}
