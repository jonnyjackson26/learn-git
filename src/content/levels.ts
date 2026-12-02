import git from 'isomorphic-git'
import { lfs, pfs, ROOT, dirname, join, mkdirp, rmrf } from '../fs'
import { commitAll, runGit, stagePaths, tokenize } from '../gitShell'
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
import l13 from './levels/13-branch-intro.md?raw'
import l14 from './levels/14-branch-create.md?raw'
import l15 from './levels/15-branch-commit.md?raw'
import l16 from './levels/16-fast-forward.md?raw'
import l17 from './levels/17-merge-commit.md?raw'
import l18 from './levels/18-branch-delete.md?raw'
import l19 from './levels/19-conflict.md?raw'
import l20 from './levels/20-show.md?raw'
import l21 from './levels/21-detached.md?raw'
import l22 from './levels/22-amend.md?raw'
import l23 from './levels/23-revert.md?raw'
import l24 from './levels/24-reset.md?raw'
import l25 from './levels/25-stash.md?raw'
import l26 from './levels/26-cherry-pick.md?raw'
import l27 from './levels/27-tag.md?raw'
import l28 from './levels/28-annotated-tag.md?raw'
import l29 from './levels/29-capstone.md?raw'
import workflowImg from './images/three-step-workflow.png'
import { renderDemos } from './demos'

const l6 = l6raw.replace(
  '{{WORKFLOW_IMAGE}}',
  `<img src="${workflowImg}" alt="Working directory, then git add, to Staging area, then git commit, to Repository" class="level-img" />`,
)

/**
 * HOW TO ADD A LEVEL  (levels are numbered from 0 across all units, in order)
 *  1. Write the instructions as markdown in ./levels/NN-name.md and import it above with `?raw`.
 *  2. Add an entry to a unit's `levels` in `units` below:
 *       - `setup`  builds the level's starting workspace (runs on a wiped workspace, every time
 *                  the level is entered, including when skipping to it from the menu).
 *                  `t.run('git ...')` runs a command exactly as if typed in the terminal.
 *       - `goals`  each goal is a label + a test comparing the workspace now vs. when the
 *                  level started. The level is complete when every goal passes. Use an empty
 *                  list for a read-only level. Checks re-run after every terminal command and
 *                  every save. Once a goal has passed it stays checked for the rest of the level.
 *  Goal tests get (now, start): see Snapshot in ../snapshot.ts. `now.commands` holds the
 *  terminal commands typed during this level; `ranGit(now, 'status')` checks for one.
 *  Progress is saved by level id, so levels can go anywhere, but never change an existing id.
 *
 *  UNIT REVIEWS: set `review` to a list of themes (see ReviewTheme). The student picks one, and it
 *  supplies the story, goals and setup. Give every review goal a `hint` (plain words, no commands).
 *
 *  DEMO VIDEOS: a line `{{demo NAME | Caption}}` in a level's markdown shows the looping clip
 *  ./demos/NAME.mp4. Consecutive demo lines sit side by side. Clips are recorded by scripts in
 *  /scripts/demos (see the README there).
 */

export interface SetupTools {
  write(path: string, content: string): Promise<void>
  init(): Promise<void>
  add(files: string[]): Promise<void>
  commit(message: string): Promise<void>
  branch(name: string, checkout?: boolean): Promise<void>
  /** run a git command line, e.g. `git switch -c feature` */
  run(line: string): Promise<void>
}

/** A review hint: what's missing, in plain words (never the command), and the lesson that taught it. */
export interface Hint {
  text: string
  /** id of the level that taught this */
  lesson: string
}

export interface Goal {
  label: string
  test: (now: Snapshot, start: Snapshot) => boolean
  /** review levels: shown by the Hint button while this is the first unmet goal */
  hint?: Hint | ((now: Snapshot, start: Snapshot) => Hint)
}

/** One project a review can be played as. Same git tasks, different files and story. */
export interface ReviewTheme {
  id: string
  /** made-up business name, shown on the picker card and as the page heading */
  name: string
  /** one line for the picker card */
  blurb: string
  /** the scenario, in markdown, without a heading */
  story: string
  goals: Goal[]
  setup: (t: SetupTools) => Promise<void>
}

export interface LevelDef {
  id: string
  title: string
  body: string
  goals: Goal[]
  setup: (t: SetupTools) => Promise<void>
  /** a unit review: the student picks one of these themes, which supplies the story, goals and setup */
  review?: ReviewTheme[]
}

export interface Level extends LevelDef {
  /** index into `units` */
  unit: number
}

export interface Unit {
  title: string
  levels: LevelDef[]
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
  async run(line) {
    const [bin, ...args] = tokenize(line)
    if (bin !== 'git') throw new Error('setup can only run git commands: ' + line)
    let output = ''
    await runGit(args, { write: s => { output += s }, onFsChange: () => {} })
    if (output.includes('\x1b[31mfatal') || output.includes('\x1b[31merror')) console.warn(`level setup: ${line}\n${output}`)
  },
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

// unit 3+: branching and beyond
const SPECIALS = 'FALL SPECIALS\n\nPumpkin Ricotta Pizza ..... $17\nApple Crumble Calzone ..... $9\n'
const HOURS_LATE = HOURS_FIXED.replace('Friday - Saturday: 11 AM - 10 PM', 'Friday - Saturday: 11 AM - 11 PM')
const MENU_TIRAMISU = MENU.replace('Cannoli ............ $5\n', 'Cannoli ............ $5\nTiramisu ........... $7\n')
const margherita = (menu: string, price: string) => menu.replace('Margherita ........ $14', 'Margherita ........ ' + price)
/** the menu at the end of unit 3: tiramisu added, margherita settled at $16 */
const MENU_U3 = margherita(MENU_TIRAMISU, '$16')
const PRICEY = MENU_U3.replace('Pepperoni .......... $16', 'Pepperoni .......... $26').replace('Supreme ............ $18', 'Supreme ............ $28')
const CATERING = 'CATERING\n\nWe cater parties of 10 or more.\nOrder 48 hours in advance.\n'
const LUNCH = 'LUNCH SPECIAL\n\nAny slice + a drink ...... $8\n'
const LUNCH_HOURS = 'Lunch special: weekdays 11 AM - 2 PM\n'
const MENU_WIP = MENU_U3.replace('Vegetarian ......... $16\n', 'Vegetarian ......... $16\nBuffalo Chicken .... $\n')
const SUMMER = 'SUMMER MENU (coming soon)\n\nPeach Prosciutto Pizza .... $18\n'
const SUMMER_DRINKS = SUMMER + '\nDRINKS\nLemonade ............ $3\n'
const HOLIDAY = '\nClosed on Thanksgiving and Christmas Day.\n'
const DOWNTOWN_MENU = margherita(MENU_TIRAMISU, '$17')
const DELIVERY_MENU = margherita(MENU_TIRAMISU, '$18')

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
/** end of unit 2: the secret ingredient is ignored */
const unit2Done = async (t: SetupTools) => {
  await baseline(t)
  await t.write('.gitignore', 'secret-ingredient.txt\n')
  await t.add(['.gitignore'])
  await t.commit('ignore the secret ingredient')
}
/** the fall-specials branch, one commit ahead of main (you're on main) */
const specialsBranch = async (t: SetupTools) => {
  await unit2Done(t)
  await t.run('git switch -c fall-specials')
  await t.write('specials.txt', SPECIALS)
  await t.run('git add specials.txt')
  await t.run('git commit -m "add fall specials"')
  await t.run('git switch main')
}
const specialsMerged = async (t: SetupTools) => { await specialsBranch(t); await t.run('git merge fall-specials') }
/** main and desserts have each moved on since they split */
const divergent = async (t: SetupTools) => {
  await specialsMerged(t)
  await t.run('git switch -c desserts')
  await t.write('menu.txt', MENU_TIRAMISU)
  await t.run('git commit -am "add tiramisu"')
  await t.run('git switch main')
  await t.write('hours.txt', HOURS_LATE)
  await t.run('git commit -am "open later on weekends"')
}
const dessertsMerged = async (t: SetupTools) => { await divergent(t); await t.run('git merge desserts') }
/** main and price-update both changed the margherita price */
const conflicting = async (t: SetupTools) => {
  await dessertsMerged(t)
  await t.run('git branch -d fall-specials')
  await t.run('git branch -d desserts')
  await t.run('git switch -c price-update')
  await t.write('menu.txt', margherita(MENU_TIRAMISU, '$16'))
  await t.run('git commit -am "margherita is now $16"')
  await t.run('git switch main')
  await t.write('menu.txt', margherita(MENU_TIRAMISU, '$15'))
  await t.run('git commit -am "raise margherita to $15"')
}
/** end of unit 3: the conflict was resolved in favor of $16, and the branch cleaned up */
const unit3Done = async (t: SetupTools) => {
  await conflicting(t)
  await t.run('git merge price-update')
  await t.write('menu.txt', MENU_U3)
  await t.run('git add menu.txt')
  await t.run('git commit')
  await t.run('git branch -d price-update')
}

// ---------- unit reviews ----------
// A review re-tests a unit without giving commands. Goals say what should be true, and each has a
// plain-words hint for the Hint button. File and branch names are exact; messages and contents are free.

/** Hints shared by the "track the folder, commit a file, check the history" goals. */
const repoHint: Hint = { text: "Git isn't tracking this folder yet. You need to create a repository first.", lesson: 'init' }
const commitHint = (file: string) => (n: Snapshot): Hint =>
  n.staged.includes(file)
    ? { text: `${file} is in the staging area. Now save it as a commit.`, lesson: 'commit' }
    : { text: `Git only commits what's in the staging area, and ${file} isn't there yet.`, lesson: 'stage' }
const logHint: Hint = { text: "Your commit is saved. Now look at the project's history and find it in the list.", lesson: 'log' }

const unit1Review = (file: string) => [
  { label: 'The folder is tracked by Git', test: (n: Snapshot) => n.isRepo, hint: repoHint },
  { label: `${file} is saved in a commit`, test: (n: Snapshot) => n.committed.includes(file), hint: commitHint(file) },
  { label: 'You checked the history', test: (n: Snapshot) => n.committed.includes(file) && ranGit(n, 'log'), hint: logHint },
]

const EXPO_README = 'RIDGELINE OUTDOOR EXPO\n\nThree days of hunting, fishing and camping gear\nat the county fairgrounds.\n'
const EXPO_VENDORS = 'VENDORS\n\nBooth 1   Timberline Knives\nBooth 2   Cedar Creek Fly Shop\nBooth 3   Northfork Optics\nBooth 4   High Plains Camp Supply\n'
const EXPO_SCHEDULE = 'SCHEDULE\n\nFriday ..... 12 PM - 8 PM\nSaturday ... 9 AM - 8 PM\nSunday ..... 10 AM - 4 PM\n'
const TACO_README = "ROSA'S TACO TRUCK\n\nStreet tacos, burritos and aguas frescas.\n"
const TACO_MENU = 'MENU\n\nCarne Asada Taco ...... $3\nAl Pastor Taco ........ $3\nChicken Burrito ....... $10\nHorchata .............. $4\n'
const TACO_HOURS = 'HOURS\n\nTuesday - Saturday: 11 AM - 9 PM\nClosed Sunday and Monday\n'

const noMarkers = (s: string | undefined) => !!s && !/^(<{7}|={7}|>{7})/m.test(s)
const ranMatch = (n: Snapshot, re: RegExp) => n.commands.some(c => re.test(c.trim()))

export const units: Unit[] = [
  {
    title: 'Getting started',
    levels: [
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
        id: 'review-1', title: 'Unit 1 review',
        body: '# Unit 1 review\n\nTime to try it on your own. There are no commands to copy this time, only a job to do. Stuck? Use the **Hint** button.\n\nPick a project:',
        setup: async () => { /* empty until a theme is picked */ },
        goals: [],
        review: [
          {
            id: 'expo', name: 'Ridgeline Outdoor Expo', blurb: 'Hunting, fishing and camping gear show',
            story: "You're helping run the **Ridgeline Outdoor Expo**. The organizer keeps the vendor list in a plain folder, and last week someone overwrote it. Nobody could get the old version back.\n\nMake sure that can't happen again: have Git keep track of this folder, save the vendor list (`vendors.txt`) in a commit, and then check that it shows up in the history.",
            goals: unit1Review('vendors.txt'),
            setup: async t => {
              await t.write('README.md', EXPO_README)
              await t.write('vendors.txt', EXPO_VENDORS)
              await t.write('schedule.txt', EXPO_SCHEDULE)
            },
          },
          {
            id: 'restaurant', name: "Rosa's Taco Truck", blurb: 'A food truck with a menu that keeps changing',
            story: "Rosa runs a taco truck and changes her menu every few weeks. She keeps it in a folder on her laptop and wants every version saved.\n\nHave Git keep track of the folder, save the menu (`menu.txt`) in a commit, and then check that it shows up in the history.",
            goals: unit1Review('menu.txt'),
            setup: async t => {
              await t.write('README.md', TACO_README)
              await t.write('menu.txt', TACO_MENU)
              await t.write('hours.txt', TACO_HOURS)
            },
          },
        ],
      },
    ],
  },
  {
    title: 'The everyday workflow',
    levels: [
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
    ],
  },
  {
    title: 'Branching & merging',
    levels: [
      {
        id: 'branch-intro', title: 'What is a branch?', body: l13,
        setup: unit2Done,
        goals: [
          { label: 'List your branches with git branch', test: n => ranMatch(n, /^git\s+branch\s*$/) },
          { label: 'Run git log --oneline and find HEAD -> main', test: n => ranMatch(n, /^git\s+log\b.*--oneline/) },
        ],
      },
      {
        id: 'branch-create', title: 'Create and switch branches', body: l14,
        setup: unit2Done,
        goals: [
          { label: 'Create a branch named fall-specials', test: n => n.branches.includes('fall-specials') },
          { label: 'Switch to fall-specials', test: n => n.branch === 'fall-specials' },
        ],
      },
      {
        id: 'branch-commit', title: 'Commit on a branch', body: l15,
        setup: async t => { await unit2Done(t); await t.run('git switch -c fall-specials'); await t.write('specials.txt', SPECIALS) },
        goals: [
          {
            label: 'Commit specials.txt on fall-specials',
            test: n => (n.branchLogs['fall-specials'] ?? []).length > (n.branchLogs.main ?? []).length,
          },
          {
            label: 'Switch back to main and watch specials.txt disappear',
            test: n => n.branch === 'main' && (n.branchLogs['fall-specials'] ?? []).length > (n.branchLogs.main ?? []).length && !n.files['specials.txt'],
          },
        ],
      },
      {
        id: 'fast-forward', title: 'Merge a branch', body: l16,
        setup: specialsBranch,
        goals: [
          { label: 'Merge fall-specials into main', test: n => (n.branchLogs.main ?? []).includes('add fall specials') },
          { label: 'Look at the result with git log --oneline', test: n => (n.branchLogs.main ?? []).includes('add fall specials') && ranMatch(n, /^git\s+log\b/) },
        ],
      },
      {
        id: 'merge-commit', title: 'When branches diverge', body: l17,
        setup: divergent,
        goals: [
          { label: 'Merge desserts into main', test: (n, s) => n.merges > s.merges && n.branch === 'main' },
          { label: 'Check that main has both the tiramisu and the new weekend hours', test: (n, s) => n.merges > s.merges && /Tiramisu/.test(n.files['menu.txt'] ?? '') && /11 PM/.test(n.files['hours.txt'] ?? '') },
        ],
      },
      {
        id: 'branch-delete', title: 'Clean up old branches', body: l18,
        setup: async t => {
          await dessertsMerged(t)
          await t.run('git switch -c pineapple')
          await t.write('menu.txt', MENU_TIRAMISU.replace('Vegetarian ......... $16\n', 'Vegetarian ......... $16\nHawaiian ........... $16\n'))
          await t.run('git commit -am "try pineapple pizza"')
          await t.run('git switch main')
        },
        goals: [
          { label: 'Delete the merged branches fall-specials and desserts', test: n => !n.branches.includes('fall-specials') && !n.branches.includes('desserts') },
          { label: 'Try git branch -d pineapple and read the warning', test: n => ranMatch(n, /^git\s+branch\s+(-d|--delete)\s+pineapple/) },
          { label: 'Force-delete pineapple with -D', test: n => !n.branches.includes('pineapple') },
        ],
      },
      {
        id: 'conflict', title: 'Merge conflicts', body: l19,
        setup: conflicting,
        goals: [
          { label: 'Merge price-update and hit a conflict', test: (n, s) => n.merging || n.merges > s.merges },
          {
            label: 'Edit menu.txt: keep one price and delete the <<<<<<<, ======= and >>>>>>> lines',
            test: (n, s) => (n.merging || n.merges > s.merges) && noMarkers(n.files['menu.txt']) && !/Margherita.*\n.*Margherita/.test(n.files['menu.txt'] ?? ''),
          },
          { label: 'Mark it resolved with git add menu.txt', test: (n, s) => (n.merging && !n.conflicts.length) || n.merges > s.merges },
          { label: 'Commit the merge', test: (n, s) => n.merges > s.merges },
        ],
      },
    ],
  },
  {
    title: 'Undoing & time travel',
    levels: [
      {
        id: 'show', title: 'Inspect an old commit', body: l20,
        setup: unit3Done,
        goals: [
          { label: 'List the history with git log --oneline', test: n => ranMatch(n, /^git\s+log\b.*--oneline/) },
          { label: 'Show the "update sunday hours" commit by its hash', test: n => ranMatch(n, /^git\s+show\s+[0-9a-f]{4,40}\s*$/i) },
          { label: 'Show the commit before HEAD with git show HEAD~1', test: n => ranMatch(n, /^git\s+show\s+HEAD[~^]/) },
        ],
      },
      {
        id: 'detached', title: 'Time travel: detached HEAD', body: l21,
        setup: unit3Done,
        goals: [
          { label: 'Check out the "add menu" commit', test: n => n.detached && n.history[0] === 'add menu' },
          { label: 'Return to the present with git switch main', test: n => n.branch === 'main' && ranMatch(n, /^git\s+(checkout|switch)\s+[0-9a-f]{4,40}|^git\s+(checkout|switch)\s+.*HEAD~/i) },
        ],
      },
      {
        id: 'amend', title: 'Fix the last commit', body: l22,
        setup: async t => {
          await unit3Done(t)
          await t.write('lunch.txt', LUNCH)
          await t.write('lunch-hours.txt', LUNCH_HOURS)
          await t.run('git add lunch.txt')
          await t.run('git commit -m "add lunch speical"')
        },
        goals: [
          { label: 'Put lunch-hours.txt into that same commit', test: (n, s) => n.committed.includes('lunch-hours.txt') && n.history.length === s.history.length },
          { label: 'Fix the message to "add lunch special"', test: (n, s) => /^add lunch special$/i.test(n.history[0] ?? '') && n.history.length === s.history.length },
        ],
      },
      {
        id: 'revert', title: 'Undo a commit safely: revert', body: l23,
        setup: async t => {
          await unit3Done(t)
          await t.write('menu.txt', PRICEY)
          await t.run('git commit -am "raise pepperoni and supreme prices"')
          await t.write('catering.txt', CATERING)
          await t.run('git add catering.txt')
          await t.run('git commit -m "add catering info"')
        },
        goals: [
          { label: 'Revert the price commit', test: (n, s) => n.history.length === s.history.length + 1 && /^Revert/.test(n.history[0] ?? '') && n.files['menu.txt'] === MENU_U3 },
          { label: 'Keep catering.txt and the original commit in history', test: (n, s) => n.history.length > s.history.length && !!n.files['catering.txt'] && n.history.includes('raise pepperoni and supreme prices') },
        ],
      },
      {
        id: 'reset', title: 'Rewind with reset', body: l24,
        setup: async t => {
          await unit3Done(t)
          await t.write('test.txt', 'testing 1\n')
          await t.run('git add test.txt')
          await t.run('git commit -m "test commit 1"')
          await t.write('test.txt', 'testing 1\ntesting 2\n')
          await t.run('git commit -am "test commit 2"')
        },
        goals: [
          {
            label: 'Undo the last commit but keep its changes staged (--soft)',
            test: n => ranMatch(n, /^git\s+reset\s+--soft/) && n.history[0] === 'test commit 1' && n.staged.includes('test.txt'),
          },
          {
            label: 'Throw away both test commits and test.txt for good (--hard)',
            test: n => ranMatch(n, /^git\s+reset\s+--hard/) && !n.history.some(h => h.startsWith('test commit')) && !n.files['test.txt'] && !n.staged.length,
          },
        ],
      },
      {
        id: 'stash', title: 'Stash it for later', body: l25,
        setup: async t => { await unit3Done(t); await t.write('menu.txt', MENU_WIP) },
        goals: [
          { label: 'Stash your unfinished menu edit', test: n => n.stashes > 0 },
          { label: 'Fix the address to 125 Main Street and commit it', test: n => n.committed.includes('location.txt') && /125 Main Street/.test(n.files['location.txt'] ?? '') && !n.unstaged.includes('location.txt') && !n.staged.includes('location.txt') },
          { label: 'Bring your menu edit back with git stash pop', test: n => n.stashes === 0 && /Buffalo Chicken/.test(n.files['menu.txt'] ?? '') && /125 Main Street/.test(n.files['location.txt'] ?? '') },
        ],
      },
    ],
  },
  {
    title: 'Cherry-pick & tags',
    levels: [
      {
        id: 'cherry-pick', title: 'Pick one commit: cherry-pick', body: l26,
        setup: async t => {
          await unit3Done(t)
          await t.run('git switch -c summer-menu')
          await t.write('summer.txt', SUMMER)
          await t.run('git add summer.txt')
          await t.run('git commit -m "start the summer menu"')
          await t.write('hours.txt', HOURS_FIXED + HOLIDAY)
          await t.run('git commit -am "add holiday closures"')
          await t.write('summer.txt', SUMMER_DRINKS)
          await t.run('git commit -am "add summer drinks"')
          await t.run('git switch main')
        },
        goals: [
          { label: 'Copy "add holiday closures" onto main', test: n => (n.branchLogs.main ?? []).includes('add holiday closures') },
          { label: 'Leave the summer menu off main', test: n => (n.branchLogs.main ?? []).includes('add holiday closures') && !(n.branchLogs.main ?? []).some(m => /summer/.test(m)) },
        ],
      },
      {
        id: 'tag', title: 'Tag a release', body: l27,
        setup: unit3Done,
        goals: [
          { label: 'Tag the current commit v1.0', test: n => n.tags.includes('v1.0') && n.tagged['v1.0'] === n.history[0] },
          { label: 'List your tags with git tag', test: n => ranMatch(n, /^git\s+tag\s*$/) },
          { label: 'Spot the tag in git log --oneline', test: n => n.tags.includes('v1.0') && ranMatch(n, /^git\s+log\b.*--oneline/) },
        ],
      },
      {
        id: 'annotated-tag', title: 'Annotated tags', body: l28,
        setup: async t => { await unit3Done(t); await t.run('git tag v1.0'); await t.run('git tag v1.0-tset') },
        goals: [
          { label: 'Delete the misspelled tag v1.0-tset', test: n => !n.tags.includes('v1.0-tset') },
          { label: 'Tag the "add menu" commit as v0.1 with an annotated tag', test: n => n.annotatedTags.includes('v0.1') && n.tagged['v0.1'] === 'add menu' },
          { label: 'Read it back with git show v0.1', test: n => n.annotatedTags.includes('v0.1') && ranMatch(n, /^git\s+show\s+v0\.1/) },
        ],
      },
    ],
  },
  {
    title: 'Final project',
    levels: [
      {
        id: 'capstone', title: 'A second location', body: l29,
        setup: async t => {
          await unit3Done(t)
          await t.run('git switch -c delivery')
          await t.write('menu.txt', DELIVERY_MENU)
          await t.write('delivery.txt', 'DELIVERY\n\nWe deliver within 5 miles.\n')
          await t.run('git add .')
          await t.run('git commit -m "add delivery"')
          await t.run('git switch main')
          await t.write('menu.txt', DOWNTOWN_MENU)
          await t.run('git commit -am "margherita is $17 this fall"')
        },
        goals: [
          {
            label: 'On a new branch called downtown, commit a file named downtown.txt',
            test: (n, s) => (n.branchLogs.downtown ?? []).length > (s.branchLogs.main ?? []).length,
          },
          { label: 'Merge downtown into main', test: n => n.branch === 'main' && n.committed.includes('downtown.txt') },
          {
            label: 'Merge delivery into main and resolve the conflict',
            test: (n, s) => n.merges > s.merges && (n.branchLogs.main ?? []).includes('add delivery') && !n.merging && noMarkers(n.files['menu.txt']),
          },
          { label: 'Delete the downtown and delivery branches', test: n => !n.branches.includes('downtown') && !n.branches.includes('delivery') && n.committed.includes('downtown.txt') },
          { label: 'Tag the finished main as v2.0 with an annotated tag', test: n => n.annotatedTags.includes('v2.0') && n.tagged['v2.0'] === (n.branchLogs.main ?? [])[0] },
        ],
      },
    ],
  },
]

/** every level in order, numbered from 0 */
export const levels: Level[] = units.flatMap((u, unit) => u.levels.map(l => ({ ...l, body: renderDemos(l.body), unit })))

/** A review level played as one theme: the theme supplies its story, goals and setup. */
export function resolveLevel(level: Level, themeId: string | null): Level {
  const theme = level.review?.find(t => t.id === themeId)
  if (!theme) return level
  return { ...level, body: `# ${level.title}: ${theme.name}\n\n${theme.story}`, goals: theme.goals, setup: theme.setup }
}

/** Level order from before progress was saved by id, used once to move an old saved level number to its id. */
export const LEGACY_LEVEL_ORDER = [
  'welcome', 'init', 'repo', 'stage', 'commit', 'log', 'workflow', 'multi-stage', 'edit-committed', 'restore',
  'diff', 'unstage', 'gitignore', 'branch-intro', 'branch-create', 'branch-commit', 'fast-forward', 'merge-commit',
  'branch-delete', 'conflict', 'show', 'detached', 'amend', 'revert', 'reset', 'stash', 'cherry-pick', 'tag',
  'annotated-tag', 'capstone',
]

// re-exported so level authors can import everything they need from one place
export { changedFiles, ranGit }
