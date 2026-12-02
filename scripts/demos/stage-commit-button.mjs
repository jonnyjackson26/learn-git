// Level 9: hours.txt is already edited (off-camera). Hover it in Source Control and click + to
// stage it, then type a message and click Commit; the commit appears in the Graph.
import { Director, SCM_CAMERA, GRAPH_CAMERA, VIEWPORT } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(9)
  const { page } = d

  // off-camera: make the level's edit (Sunday 8 PM -> 6 PM) and save, so hours.txt shows M
  await page.locator('.pane-files .tree-row', { hasText: 'hours.txt' }).click()
  const sunday = page.locator('.view-line', { hasText: 'Sunday' })
  await sunday.waitFor()
  const eight = await d.textPoint(sunday, '8 PM')
  await page.mouse.dblclick(eight.x + 4, eight.y + 2)
  await page.keyboard.type('6')
  await page.keyboard.press('Control+S')
  const row = page.locator('.pane-scm .scm-row', { hasText: 'hours.txt' })
  await row.waitFor()
  await page.mouse.move(VIEWPORT.width - 2, VIEWPORT.height - 2)
  await page.waitForTimeout(400)

  const stage = row.locator('button[title="Stage"]')
  const message = page.locator('.pane-scm textarea')
  const commit = page.locator('.pane-scm .btn.full', { hasText: 'Commit' })

  await d.hold(1.0)                          // full view: where the panel is
  await d.zoomTo(SCM_CAMERA)                 // Source Control panel
  await d.hold(0.3)
  await d.moveTo(row, 1.0, { x: -40, y: 4 }) // hovering the row reveals its buttons
  await d.hold(0.8)
  await d.moveTo(stage, 0.6, { x: 2, y: 3 })
  await d.hold(0.4)
  await d.click()
  await page.locator('.pane-scm', { hasText: 'Staged Changes' }).waitFor()
  await d.hold(0.8)
  await d.moveTo(message, 0.9, { x: 40, y: 6 })
  await d.click()
  await d.hold(0.3)
  await d.type('update sunday hours')
  await d.hold(0.5)
  await d.moveTo(commit, 0.7)
  await d.hold(0.4)
  await d.click()
  await page.locator('.graph-msg', { hasText: 'update sunday hours' }).waitFor()
  await d.hold(0.6)
  d.cursor.visible = false
  await d.zoomTo(GRAPH_CAMERA, 1.0)          // the new commit in the Graph
  await d.hold(2.6)
}
