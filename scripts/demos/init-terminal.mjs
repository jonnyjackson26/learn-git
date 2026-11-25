// Level 1: click into the terminal and run `git init`.
import { Director } from './lib.mjs'

/** @param {Director} d */
export default async function (d) {
  await d.openLevel(1)
  await d.startInTerminal()
  await d.typeCommand('git init')
  await d.page.getByText('Initialized empty Git repository').waitFor()
  await d.hold(3.0)
}
