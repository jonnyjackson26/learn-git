// Level 17 stills: the Explorer on fall-specials (specials.txt there) vs on main (gone),
// each with the status bar underneath so the current branch is visible.
import { Director } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(17)
  await d.runCommand('git add specials.txt')
  await d.runCommand('git commit -m "add fall specials"')

  const view = [{ x: 48, y: 30, w: 260, h: 184 }, { x: 0, y: 698, w: 260, h: 22 }]
  const specials = d.page.locator('.pane-files .tree-row', { hasText: 'specials.txt' })
  const branch = d.page.locator('.statusbar .sb-item').first()

  await d.still('specials-on-branch', view, { highlight: [specials, { loc: branch, inset: 0 }] })
  await d.runCommand('git switch main')
  await specials.waitFor({ state: 'detached' })
  await d.still('specials-on-main', view, { highlight: branch, inset: 0 })
}
