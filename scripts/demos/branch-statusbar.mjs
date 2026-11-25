// Level 14 stills: the status bar's branch name before and after switching to fall-specials.
import { Director } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(14)
  const statusBar = { x: 0, y: 698, w: 260, h: 22 }
  const branch = d.page.locator('.statusbar .sb-item').first()

  await d.still('branch-statusbar-main', statusBar, { highlight: branch, inset: 0 })
  await d.runCommand('git switch -c fall-specials')
  await d.page.locator('.statusbar .sb-item', { hasText: 'fall-specials' }).waitFor()
  await d.still('branch-statusbar-fall-specials', statusBar, { highlight: branch, inset: 0 })
}
