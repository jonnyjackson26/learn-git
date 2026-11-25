// Level 12: right-click the Explorer > New File > .gitignore, add secret-ingredient.txt, save,
// and the secret file disappears from Source Control.
import { Director, EXPLORER_CAMERA, SCM_CAMERA } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(12)

  await d.hold(1.0)                          // full view
  await d.zoomTo(EXPLORER_CAMERA)            // the file list
  await d.hold(0.3)
  await d.moveTo({ x: 150, y: 215 }, 1.0)    // empty space under the files
  await d.rightClick()
  const newFile = d.page.locator('.menu-item', { hasText: 'New File' })
  await newFile.waitFor()
  await d.hold(0.5)
  await d.moveTo(newFile, 0.6, { x: -50, y: 3 })
  await d.hold(0.3)
  await d.click()

  // The name box opens at the top; this view also holds the first lines of the editor.
  await d.page.locator('.quick input').waitFor()
  await d.zoomTo({ x: 308, y: 0, w: 700 }, 1.0)
  await d.moveBy(120, 120, 0.4)
  await d.hold(0.3)
  await d.type('.gitignore')
  await d.hold(0.4)
  await d.press('Enter')
  await d.page.locator('.tab', { hasText: '.gitignore' }).waitFor()
  await d.hold(0.6)
  await d.type('secret-ingredient.txt', 14)
  await d.hold(0.5)
  await d.key('Control+S', 'Ctrl + S')       // save
  await d.page.locator('.pane-scm .scm-row', { hasText: 'secret-ingredient.txt' }).waitFor({ state: 'detached' })
  await d.hold(0.3)
  d.cursor.visible = false
  await d.zoomTo(SCM_CAMERA, 1.2)            // secret-ingredient.txt is gone; .gitignore is new
  await d.hold(2.8)
}
