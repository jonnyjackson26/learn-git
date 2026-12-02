// Level 19 stills: the Graph with two diverged branches, then joined by a merge commit.
import { Director } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(19)
  const graph = { x: 48, y: 493, w: 260, h: 160 }

  await d.still('merge-graph-before', graph)
  await d.runCommand('git merge desserts')
  await d.page.locator('.graph-msg', { hasText: 'Merge branch' }).waitFor()
  await d.still('merge-graph-after', graph)
}
