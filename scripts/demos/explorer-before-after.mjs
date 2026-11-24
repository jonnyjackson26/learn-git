// Level 2 stills: the file explorer before and after `git init` (a .git folder appears).
import { Director } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(1) // level 1 starts without a repo
  // Top of the explorer (header + two rows), same size for both images.
  const rect = { x: 48, y: 30, w: 260, h: 86 }

  await d.still('explorer-before', rect)
  await d.runCommand('git init')
  const gitFolder = d.page.locator('.pane-files .tree-row', { hasText: '.git' })
  await gitFolder.waitFor()
  await d.still('explorer-after', rect, { highlight: gitFolder })
}
