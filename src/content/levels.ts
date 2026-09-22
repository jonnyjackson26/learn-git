import git from 'isomorphic-git'
import { lfs, pfs, ROOT, dirname, join, mkdirp, rmrf } from '../fs'
import { commitAll, stagePaths } from '../gitShell'
import { Snapshot, changedFiles, ranGit } from '../snapshot'

import l0 from './levels/00-welcome.md?raw'
import l1 from './levels/01-init.md?raw'
import l2 from './levels/02-repo.md?raw'
import l3 from './levels/03-stage.md?raw'
import l4 from './levels/04-commit.md?raw'
import l5 from './levels/05-log.md?raw'
import l6raw from './levels/06-workflow.md?raw'
import l7 from './levels/07-multi-stage.md?raw'
import l8 from './levels/08-edit-committed.md?raw'
import l9 from './levels/09-restore.md?raw'
import l10 from './levels/10-diff.md?raw'
import l11 from './levels/11-unstage.md?raw'
import l12 from './levels/12-gitignore.md?raw'
import workflowImg from './images/three-step-workflow.png'

const l6 = l6raw.replace(
  '{{WORKFLOW_IMAGE}}',
  `<img src="${workflowImg}" alt="Working directory, then git add, to Staging area, then git commit, to Repository" class="level-img" />`,
)

/**
 * HOW TO ADD A LEVEL  (levels are numbered from 0, by position in `levels`)
 *  1. Write the instructions as markdown in ./levels/NN-name.md and import it above with `?raw`.
 *  2. Add an entry to `levels` below:
 *       - `setup`  builds the level's starting workspace (runs on a wiped workspace, every time
 *                  the level is entered, including when skipping to it from the menu)
 *       - `goals`  each goal is a label + a test comparing the workspace now vs. when the
 *                  level started. The level is complete when every goal passes. Use an empty
 *                  list for a read-only level. Checks re-run after every terminal command and
 *                  every save. Once a goal has passed it stays checked for the rest of the level.
 *  Goal tests get (now, start): see Snapshot in ../snapshot.ts. `now.commands` holds the
 *  terminal commands typed during this level; `ranGit(now, 'status')` checks for one.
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

const README = 'THE BRICK OVEN\n\nA neighborhood pizza restaurant serving\npizza, calzones, salads, and desserts.\n\nWelcome!\n'
const MENU = 'THE BRICK OVEN MENU\n\nPIZZA\nMargherita ........ $14\nPepperoni .......... $16\nSupreme ............ $18\nVegetarian ......... $16\n\nSIDES\nGarlic Knots ....... $6\nHouse Salad ........ $7\n\nDESSERT\nCannoli ............ $5\n'
const HOURS = 'HOURS\n\nMonday - Thursday: 11 AM - 9 PM\nFriday - Saturday: 11 AM - 10 PM\nSunday: 12 PM - 8 PM\n'
const HOURS_FIXED = HOURS.replace('Sunday: 12 PM - 8 PM', 'Sunday: 12 PM - 6 PM')
const LOCATION = 'LOCATION\n\n123 Main Street\nProvo, Utah\n\nParking is available behind\nthe restaurant.\n'
const LOCATION_DELIVERY = LOCATION + '\nWe now deliver!\n'
const MENU_TYPO = MENU.replace('Margherita ........ $14', 'Margherita ........ $1400')
const SECRET = 'THE SECRET INGREDIENT\n\nA pinch of love.\n(And a lot of garlic.)\n\nDo not let this leave the kitchen.\n'

// each level builds on the previous one: a repo with README.md, staged, then committed
const readmeOnly = async (t: SetupTools) => { await t.write('README.md', README) }
const freshRepo = async (t: SetupTools) => { await readmeOnly(t); await t.init() }
const stagedReadme = async (t: SetupTools) => { await freshRepo(t); await t.add(['README.md']) }
const firstCommit = async (t: SetupTools) => { await stagedReadme(t); await t.commit('first commit') }
const withRestaurantFiles = async (t: SetupTools) => {
  await firstCommit(t)
  await t.write('menu.txt', MENU)
  await t.write('hours.txt', HOURS)
  await t.write('location.txt', LOCATION)
}
const menuCommitted = async (t: SetupTools) => {
  await withRestaurantFiles(t)
  await t.add(['menu.txt'])
  await t.commit('add menu')
}
const allCommitted = async (t: SetupTools) => {
  await menuCommitted(t)
  await t.add(['hours.txt', 'location.txt'])
  await t.commit('add hours and location')
}
/** baseline for levels 9+: everything committed, and Sunday hours already fixed to 6 PM */
const baseline = async (t: SetupTools) => {
  await allCommitted(t)
  await t.write('hours.txt', HOURS_FIXED)
  await t.add(['hours.txt'])
  await t.commit('update sunday hours')
}

export const levels: Level[] = [
  {
    id: 'welcome', title: 'Welcome', body: l0,
    setup: async () => { /* empty workspace */ },
    goals: [],
  },
  {
    id: 'init', title: 'Create a repository', body: l1,
    setup: readmeOnly,
    goals: [{ label: 'Create a repository (git init)', test: n => n.isRepo }],
  },
  {
    id: 'repo', title: 'What is a repository?', body: l2,
    setup: freshRepo,
    goals: [],
  },
  {
    id: 'stage', title: 'Stage a file', body: l3,
    setup: freshRepo,
    goals: [{ label: 'Stage README.md', test: n => n.staged.includes('README.md') }],
  },
  {
    id: 'commit', title: 'Make a commit', body: l4,
    setup: stagedReadme,
    goals: [{ label: 'Make your first commit', test: (n, s) => n.commits > s.commits }],
  },
  {
    id: 'log', title: 'Your commit history', body: l5,
    setup: firstCommit,
    goals: [{ label: 'Run git log in the terminal', test: n => ranGit(n, 'log') }],
  },
  {
    id: 'workflow', title: 'The three-step workflow', body: l6,
    setup: withRestaurantFiles,
    goals: [
      { label: 'Stage menu.txt (working directory → staging area)', test: n => n.staged.includes('menu.txt') },
      { label: 'Commit it (staging area → repository)', test: n => n.committed.includes('menu.txt') },
    ],
  },
  {
    id: 'multi-stage', title: 'Staging multiple files', body: l7,
    setup: menuCommitted,
    goals: [
      { label: 'Stage both hours.txt and location.txt', test: n => n.staged.includes('hours.txt') && n.staged.includes('location.txt') },
      { label: 'Commit them', test: n => n.committed.includes('hours.txt') && n.committed.includes('location.txt') },
      { label: 'Run git log to confirm the commit', test: n => ranGit(n, 'log') },
    ],
  },
  {
    id: 'edit-committed', title: 'Editing a committed file', body: l8,
    setup: allCommitted,
    goals: [
      {
        label: 'Change the Sunday closing time to 6 PM and save',
        test: n => /Sunday:\s*12\s*PM\s*-\s*6\s*PM/.test(n.files['hours.txt'] ?? ''),
      },
      { label: 'Stage and commit the change', test: (n, s) => n.commits > s.commits },
    ],
  },
  {
    id: 'restore', title: 'Undo an unwanted edit', body: l9,
    setup: async t => { await baseline(t); await t.write('menu.txt', MENU_TYPO) },
    goals: [{ label: 'Discard the typo with git restore', test: n => !n.unstaged.includes('menu.txt') }],
  },
  {
    id: 'diff', title: 'See what changed', body: l10,
    setup: async t => { await baseline(t); await t.write('location.txt', LOCATION_DELIVERY) },
    goals: [
      { label: 'Run git diff to see the unstaged change', test: n => ranGit(n, 'diff') },
      { label: 'Stage location.txt', test: n => n.staged.includes('location.txt') },
      { label: 'Run git diff --staged', test: n => n.commands.some(c => /--staged/.test(c)) },
    ],
  },
  {
    id: 'unstage', title: "Oops, don't stage that", body: l11,
    setup: async t => { await baseline(t); await t.write('secret-ingredient.txt', SECRET); await t.add(['secret-ingredient.txt']) },
    goals: [{
      label: 'Unstage secret-ingredient.txt',
      test: n => !n.staged.includes('secret-ingredient.txt') && n.untracked.includes('secret-ingredient.txt'),
    }],
  },
  {
    id: 'gitignore', title: 'Keep it secret: .gitignore', body: l12,
    setup: async t => { await baseline(t); await t.write('secret-ingredient.txt', SECRET) },
    goals: [
      {
        label: 'Add secret-ingredient.txt to .gitignore',
        test: n => (n.files['.gitignore'] ?? '').split(/\r?\n/).map(l => l.trim()).includes('secret-ingredient.txt'),
      },
      { label: 'Commit your .gitignore file', test: n => n.committed.includes('.gitignore') },
    ],
  },
]

// re-exported so level authors can import everything they need from one place
export { changedFiles, ranGit }
