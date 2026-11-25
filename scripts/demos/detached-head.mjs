// Level 21 stills: the Explorer + status bar on main, then after checking out the old
// `add menu` commit (hours.txt and location.txt vanish, status bar says detached HEAD).
import { Director } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(21)
  const view = [{ x: 48, y: 30, w: 260, h: 184 }, { x: 0, y: 698, w: 260, h: 22 }]
  const branch = d.page.locator('.statusbar .sb-item').first()

  await d.still('detached-before', view, { highlight: branch, inset: 0 })

  await d.runCommand('git log --oneline')
  const log = await d.page.locator('.xterm-rows').innerText()
  const hash = /([0-9a-f]{7}) add menu/.exec(log)?.[1]
  if (!hash) throw new Error('could not find the "add menu" hash in git log output')
  await d.runCommand(`git checkout ${hash}`)
  await d.page.locator('.statusbar .sb-item', { hasText: 'detached HEAD' }).waitFor()
  await d.still('detached-after', view, { highlight: branch, inset: 0 })
}
