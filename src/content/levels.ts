import git from 'isomorphic-git'
import { lfs, pfs, ROOT, dirname, join, mkdirp, rmrf } from '../fs'
import { commitAll, stagePaths } from '../gitShell'
import { Snapshot, changedFiles } from '../snapshot'

import l1 from './levels/01-init.md?raw'
import l2 from './levels/02-stage.md?raw'
import l3 from './levels/03-commit.md?raw'
import l4 from './levels/04-edit.md?raw'
import l5 from './levels/05-unstage.md?raw'
import l6 from './levels/06-branch.md?raw'

/**
 * HOW TO ADD A LEVEL
 *  1. Write the instructions as markdown in ./levels/NN-name.md and import it above with `?raw`.
 *  2. Add an entry to `levels` below:
 *       - `setup`  builds the level's starting workspace (runs on a wiped workspace, every time
 *                  the level is entered, including when skipping to it from the menu)
 *       - `goals`  each goal is a label + a test comparing the workspace now vs. when the
 *                  level started. The level is complete when every goal passes. Checks re-run
 *                  after every terminal command and every save.
 */

export interface SetupTools {
  write(path: string, content: string): Promise<void>
  init(): Promise<void>
  add(files: string[]): Promise<void>
  commit(message: string): Promise<void>
  branch(name: string, checkout?: boolean): Promise<void>
}

export interface Goal {
  label: string
  test: (now: Snapshot, start: Snapshot) => boolean
}

export interface Level {
  id: string
  title: string
  body: string
  goals: Goal[]
  setup: (t: SetupTools) => Promise<void>
}

const tools: SetupTools = {
  async write(path, content) {
    const p = join(ROOT, path)
    await mkdirp(dirname(p))
    await pfs.writeFile(p, content, 'utf8')
  },
  async init() { await git.init({ fs: lfs, dir: ROOT, defaultBranch: 'main' }) },
  async add(files) { await stagePaths(files) },
  async commit(message) { await commitAll(message) },
  async branch(name, checkout = false) { await git.branch({ fs: lfs, dir: ROOT, ref: name, checkout }) },
}

/** Wipe the workspace (including .git), then build the level's starting state. */
export async function setupLevel(level: Level) {
  await mkdirp(ROOT)
  for (const n of await pfs.readdir(ROOT)) await rmrf(join(ROOT, n))
  await level.setup(tools)
}

const README = '# Sample project\n\nA tiny project to practice git with.\n'
const HELLO = 'export function greet(name: string): string {\n  return `Hello, ${name}!`\n}\n\nconsole.log(greet("world"))\n'
const NOTES = 'Things to remember:\n- commit early\n- commit often\n'

const starterFiles = async (t: SetupTools) => {
  await t.write('README.md', README)
  await t.write('hello.ts', HELLO)
  await t.write('notes.txt', NOTES)
}
const committedRepo = async (t: SetupTools) => {
  await starterFiles(t)
  await t.init()
  await t.add(['README.md', 'hello.ts', 'notes.txt'])
  await t.commit('Initial commit')
}

export const levels: Level[] = [
  {
    id: 'init', title: 'Create a repository', body: l1,
    setup: starterFiles,
    goals: [{ label: 'Initialize a repository with git init', test: n => n.isRepo }],
  },
  {
    id: 'stage', title: 'Stage a file', body: l2,
    setup: async t => { await starterFiles(t); await t.init() },
    goals: [{ label: 'Stage at least one file with git add', test: n => n.staged.length > 0 }],
  },
  {
    id: 'commit', title: 'Make a commit', body: l3,
    setup: async t => { await starterFiles(t); await t.init(); await t.add(['README.md', 'hello.ts']) },
    goals: [{ label: 'Create a new commit with git commit -m "..."', test: (n, s) => n.commits > s.commits }],
  },
  {
    id: 'edit', title: 'Edit and save a file', body: l4,
    setup: committedRepo,
    goals: [{ label: 'Change a file and save it (Ctrl+S)', test: (n, s) => changedFiles(n, s).length > 0 }],
  },
  {
    id: 'unstage', title: 'Unstage a change', body: l5,
    setup: async t => {
      await committedRepo(t)
      await t.write('hello.ts', HELLO + '\n// a staged change\n')
      await t.add(['hello.ts'])
    },
    goals: [
      { label: 'Unstage the staged change', test: n => n.staged.length === 0 },
      { label: 'Keep your edit in the working folder', test: n => n.unstaged.length > 0 },
    ],
  },
  {
    id: 'branch', title: 'Create a branch', body: l6,
    setup: committedRepo,
    goals: [
      { label: 'Create a new branch', test: (n, s) => n.branches.length > s.branches.length },
      { label: 'Switch to the new branch', test: (n, s) => !!n.branch && n.branch !== s.branch },
    ],
  },
]
