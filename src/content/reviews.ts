/**
 * UNIT REVIEWS: the last level of each unit. Each review has its own made-up business.
 *  - The story is two or three sentences. No commands are ever given.
 *  - Each goal is one numbered step: one action, named with the Git term the lessons taught
 *    ("Stage vendors.txt"), never a vague state ("the folder is tracked").
 *  - Every step has a `hint`: what's missing right now in plain words, plus the lesson that taught it.
 *  - File and branch names are exact. Commit messages and file contents are up to the student.
 *  - Steps count in order: a step passes only once every step before it has. A command only counts
 *    if it worked and was typed during that step's turn (from `n.since` on), so use `ran()` for them.
 *  - `onPass` changes the workspace once a step passes (a scripted surprise, like a teammate's edit).
 *    `n.fired[i]` is the number of commands typed when step i's event ran.
 *  - If a mistake can't be undone with what the student has learned so far, the hint says to restart.
 */
import type { Goal, Hint, LevelDef, SetupTools } from './levels'
import type { Snapshot } from '../snapshot'
import { MOD } from '../platform'

const hint = (text: string, lesson: string): Hint => ({ text, lesson })
/** a command matching `re` worked, and was typed during this step's turn (or from `from`, if later) */
const ran = (n: Snapshot, re: RegExp, from = 0) =>
  n.commands.some((c, i) => i >= Math.max(n.since, from) && !n.failed.includes(i) && re.test(c.trim()))
/** for a mistake the student can't undo yet with what they've learned */
const restart = (review: string) => `You haven't learned how to undo that yet, so start this review again: pick "${review}" from the level menu at the top.`
const log = (n: Snapshot, branch: string) => n.branchLogs[branch] ?? []
const noMarkers = (s: string | undefined) => !!s && !/^(<{7}|={7}|>{7})/m.test(s)
const count = (s: string | undefined, re: RegExp) => (s ?? '').match(re)?.length ?? 0
const NO_COMMANDS = 'No commands are given this time. Stuck on a step? Press **Hint**.'

/** Write files and commit them all as one commit. */
async function commitFiles(t: SetupTools, files: Record<string, string>, message: string) {
  for (const [path, text] of Object.entries(files)) await t.write(path, text)
  await t.add(Object.keys(files))
  await t.commit(message)
}

// ---------- shared steps ----------

const createRepo: Goal = {
  label: 'Create a Git repository in this folder',
  test: n => n.isRepo,
  hint: hint("There's no repository in this folder yet, so Git can't save anything here. Create one first.", 'init'),
}

/** Hint for "commit this file": stage it first, then commit. */
const stageThenCommit = (file: string, lesson = 'commit') => (n: Snapshot): Hint =>
  n.staged.includes(file)
    ? hint(`${file} is in the staging area. Now make a commit, with a message that says what you saved.`, lesson)
    : hint(`${file} has changes that aren't staged yet. Stage it, then commit.`, 'stage')

/** "Create a branch named X and switch to it" */
const createBranch = (name: string): Goal => ({
  label: `Create a branch named ${name} and switch to it`,
  test: n => n.branch === name,
  hint: n => n.branches.includes(name)
    ? hint(`The ${name} branch exists, but you're still on ${n.branch ?? 'a commit'}. Switch to ${name}.`, 'branch-create')
    : hint(`Create a new branch called ${name} and switch to it. One command can do both.`, 'branch-create'),
})

/** "On branch X, create a file named F and commit it" */
const commitNewFileOn = (branch: string, file: string): Goal => ({
  label: `On ${branch}, create a file named ${file} and commit it`,
  // the commit must be on the branch itself, not one made on main before the branch existed
  test: n => n.branch === branch && n.committed.includes(file) && log(n, branch).length > log(n, 'main').length,
  hint: n => {
    if (n.branch !== branch) return hint(`You're on ${n.branch ?? 'a commit'}. Switch to ${branch} first, so the commit goes there.`, 'branch-commit')
    if (n.files[file] === undefined) return hint(`Create a new file named ${file}: right-click in the Explorer, choose New File, type anything in it, and save (${MOD}+S).`, 'gitignore')
    if (n.committed.includes(file) && !n.staged.includes(file) && !n.unstaged.includes(file))
      return hint(`${file} was committed on main, not on ${branch}. Change something in ${file}, save, and commit it here on ${branch}.`, 'branch-commit')
    return stageThenCommit(file, 'branch-commit')(n)
  },
})

/** "Switch back to main and merge X into it" (a fast-forward) */
const mergeBack = (branch: string): Goal => ({
  label: `Switch back to main and merge ${branch} into it`,
  test: n => n.branch === 'main' && log(n, branch).length > 0 && log(n, 'main').includes(log(n, branch)[0]),
  hint: n => n.branch !== 'main'
    ? hint(`You're on ${n.branch ?? 'a commit'}. Switch to main first: you always merge into the branch you're on.`, 'fast-forward')
    : hint(`You're on main. Now merge ${branch} into it.`, 'fast-forward'),
})

// ---------- Unit 1: Ridgeline Outdoor Expo ----------

const EXPO_README = 'RIDGELINE OUTDOOR EXPO\n\nThree days of hunting, fishing and camping gear\nat the county fairgrounds.\n'
const EXPO_VENDORS = 'VENDORS\n\nBooth 1   Timberline Knives\nBooth 2   Cedar Creek Fly Shop\nBooth 3   Northfork Optics\nBooth 4   High Plains Camp Supply\n'
const EXPO_SCHEDULE = 'SCHEDULE\n\nFriday ..... 12 PM - 8 PM\nSaturday ... 9 AM - 8 PM\nSunday ..... 10 AM - 4 PM\n'

export const review1: LevelDef = {
  id: 'review-1', title: 'Unit 1 review', review: true,
  body: "# Unit 1 review: Ridgeline Outdoor Expo\n\nThe expo's vendor list keeps getting overwritten, and nobody can get the old version back. Use Git to save a copy of `vendors.txt` that can't be lost.\n\n" + NO_COMMANDS,
  setup: async t => {
    await t.write('README.md', EXPO_README)
    await t.write('vendors.txt', EXPO_VENDORS)
    await t.write('schedule.txt', EXPO_SCHEDULE)
  },
  goals: [
    createRepo,
    {
      label: 'Stage vendors.txt',
      test: n => n.staged.includes('vendors.txt') || n.committed.includes('vendors.txt'),
      hint: hint('Git only commits files that are in the staging area, and vendors.txt is not there yet. Add it.', 'stage'),
    },
    {
      label: 'Commit vendors.txt',
      test: n => n.committed.includes('vendors.txt'),
      hint: stageThenCommit('vendors.txt'),
    },
    {
      label: 'View the commit history and find your commit',
      test: n => n.committed.includes('vendors.txt') && ran(n, /^git\s+log\b/),
      hint: hint('Your commit is saved. Now show the list of commits in this repository.', 'log'),
    },
  ],
}

// ---------- Unit 2: Rosa's Taco Truck ----------

const TACO_README = "ROSA'S TACO TRUCK\n\nStreet tacos, burritos and aguas frescas.\n"
const TACO_MENU = 'MENU\n\nCarne Asada Taco ...... $3\nAl Pastor Taco ........ $3\nChicken Burrito ....... $10\nHorchata .............. $4\n'
const TACO_HOURS = 'HOURS\n\nTuesday - Saturday: 11 AM - 9 PM\nClosed Sunday and Monday\n'
const TACO_HOURS_JUNK = 'HOURS\n\nTuesday - Saturday: 11 AM - 9 PM\nOPEN 24/7 LOL\nFREE TACOS FOR EVERYONE!!!\n'
const SALSA = 'SECRET SALSA\n\nRoasted tomatillos, 3 serranos, garlic,\nlime, and a pinch of cumin.\n\nNever share this recipe.\n'
const TACO_KEEP = ['.gitignore', 'README.md', 'menu.txt', 'hours.txt']
const burrito11 = (n: Snapshot) => /Chicken Burrito[ .]*\$11\b/.test(n.files['menu.txt'] ?? '')
/** hours.txt is back to Rosa's real hours: none of the nephew's lines are left */
const realHours = (n: Snapshot) => {
  const h = n.files['hours.txt'] ?? ''
  return h.includes('Tuesday - Saturday: 11 AM - 9 PM') && h.includes('Closed Sunday and Monday') && !/24\/7|FREE TACOS/i.test(h)
}

export const review2: LevelDef = {
  id: 'review-2', title: 'Unit 2 review', review: true,
  body: "# Unit 2 review: Rosa's Taco Truck\n\nRosa wants her taco truck's files saved in Git. Her secret salsa recipe (`secret-salsa.txt`) must never go into the repository, not even once. And watch out: her nephew likes to borrow the laptop.\n\n" + NO_COMMANDS,
  setup: async t => {
    await t.write('README.md', TACO_README)
    await t.write('menu.txt', TACO_MENU)
    await t.write('hours.txt', TACO_HOURS)
    await t.write('secret-salsa.txt', SALSA)
  },
  goals: [
    createRepo,
    {
      label: 'Add secret-salsa.txt to a .gitignore file and save it',
      test: n => (n.files['.gitignore'] ?? '').split(/\r?\n/).map(l => l.trim()).includes('secret-salsa.txt'),
      hint: n => n.files['.gitignore'] === undefined
        ? hint(`Create a new file named .gitignore: right-click in the Explorer, choose New File. Write secret-salsa.txt on its own line, then save (${MOD}+S).`, 'gitignore')
        : hint(`.gitignore exists, but secret-salsa.txt isn't listed in it yet. Add the name on its own line, spelled exactly the same, and save (${MOD}+S).`, 'gitignore'),
    },
    {
      label: 'Commit .gitignore, README.md, menu.txt and hours.txt (but not secret-salsa.txt)',
      test: n => TACO_KEEP.every(f => n.committed.includes(f)) && !n.committed.includes('secret-salsa.txt'),
      hint: n => {
        if (n.committed.includes('secret-salsa.txt')) return hint('secret-salsa.txt was saved in a commit, which is what we needed to avoid. ' + restart('Unit 2 review'), 'gitignore')
        if (n.staged.includes('secret-salsa.txt')) return hint('secret-salsa.txt is in the staging area. Unstage it before you commit.', 'unstage')
        const missing = TACO_KEEP.filter(f => !n.staged.includes(f) && !n.committed.includes(f))
        if (missing.length) return hint(`Stage the files that should be saved. Not staged yet: ${missing.join(', ')}.`, 'multi-stage')
        return hint('Everything that should be saved is staged. Now commit it.', 'commit')
      },
    },
    {
      label: 'In menu.txt, change the Chicken Burrito price from $10 to $11 and save',
      test: burrito11,
      hint: hint(`Open menu.txt from the Explorer, change $10 to $11 on the Chicken Burrito line, and save (${MOD}+S).`, 'edit-committed'),
    },
    {
      label: 'Commit the new price',
      test: n => burrito11(n) && n.committed.includes('menu.txt') && !n.staged.includes('menu.txt') && !n.unstaged.includes('menu.txt'),
      hint: n => n.staged.includes('menu.txt')
        ? hint('menu.txt is staged. Now commit it.', 'edit-committed')
        : hint("menu.txt has a change that isn't staged yet. Stage it, then commit.", 'edit-committed'),
      onPass: async t => {
        await t.write('hours.txt', TACO_HOURS_JUNK)
        return "Rosa's nephew just borrowed the laptop and typed over hours.txt. See step 6."
      },
    },
    {
      label: "Rosa's nephew changed hours.txt. View exactly which lines he changed",
      test: n => n.fired[4] !== undefined && ran(n, /^git\s+diff\b/, n.fired[4]),      hint: hint('Git can show the lines that changed in your files since the last commit. Ask it to show them.', 'diff'),
    },
    {
      label: 'Throw away his changes so hours.txt matches your last commit (don\'t commit them)',
      test: n => n.fired[4] !== undefined && realHours(n) && !n.staged.includes('hours.txt') && !n.unstaged.includes('hours.txt'),
      hint: n => {
        if (n.staged.includes('hours.txt')) return hint('His changes are in the staging area. Unstage them first, then throw them away.', 'unstage')
        if (n.unstaged.includes('hours.txt')) return hint('Put hours.txt back to how it was in your last commit. This throws his changes away for good.', 'restore')
        return hint("His changes were committed. Open hours.txt, delete his two lines so only Rosa's real hours are left, save, and commit that.", 'edit-committed')
      },
    },
  ],
}

// ---------- Unit 3: Cedar Valley Hawks ----------

const HAWKS_README = 'CEDAR VALLEY HAWKS\n\nU12 youth soccer team.\n'
const HAWKS_ROSTER = 'ROSTER\n\nCaptain: TBD\n\n#4  Sam Patel\n#7  Ava Brooks\n#9  Leo Martin\n#10 Mia Chen\n'
const HAWKS_SCHEDULE = 'SCHEDULE\n\nSat Sep 6 ..... vs. River City\nSat Sep 13 .... at Pine Hill\n'
const HAWKS_PRACTICE = 'PRACTICE\n\nTuesday and Thursday, 5 - 6:30 PM\nLions Park, field 2\n'
const captainBranch = 'make Mia captain'

export const review3: LevelDef = {
  id: 'review-3', title: 'Unit 3 review', review: true,
  body: '# Unit 3 review: Cedar Valley Hawks\n\nYou keep the files for the **Cedar Valley Hawks**, a youth soccer team. Two coaches have each been working on their own branch (`practice-times` and `captain`), and the team just signed up for a tournament.\n\n' + NO_COMMANDS,
  setup: async t => {
    await t.init()
    await commitFiles(t, { 'README.md': HAWKS_README, 'roster.txt': HAWKS_ROSTER }, 'add roster')
    await commitFiles(t, { 'schedule.txt': HAWKS_SCHEDULE }, 'add schedule')
    await t.run('git switch -c practice-times')
    await commitFiles(t, { 'practice.txt': HAWKS_PRACTICE }, 'add practice times')
    await t.run('git switch main')
    await t.run('git switch -c captain')
    await t.write('roster.txt', HAWKS_ROSTER.replace('Captain: TBD', 'Captain: Mia Chen'))
    await t.run(`git commit -am "${captainBranch}"`)
    await t.run('git switch main')
    await t.write('roster.txt', HAWKS_ROSTER.replace('Captain: TBD', 'Captain: Leo Martin'))
    await t.run('git commit -am "make Leo captain"')
  },
  goals: [
    createBranch('tournament'),
    commitNewFileOn('tournament', 'tournament.txt'),
    mergeBack('tournament'),
    {
      label: 'Merge practice-times into main',
      test: n => n.branch === 'main' && log(n, 'main').includes('add practice times'),
      hint: n => n.branch !== 'main'
        ? hint(`You're on ${n.branch ?? 'a commit'}. Switch to main first.`, 'merge-commit')
        : hint('practice-times and main have both changed since they split, so Git will make a merge commit. Merge practice-times into main.', 'merge-commit'),
    },
    {
      label: 'Merge captain into main (it will stop with a conflict)',
      test: n => n.merging || log(n, 'main').includes(captainBranch),
      hint: n => n.branch !== 'main'
        ? hint(`You're on ${n.branch ?? 'a commit'}. Switch to main first.`, 'conflict')
        : hint('Merge captain into main. Both branches changed the Captain line in roster.txt, so expect a conflict.', 'conflict'),
    },
    {
      label: 'Fix roster.txt: keep one captain, delete the <<<<<<<, ======= and >>>>>>> lines, and save',
      test: n => (n.merging || log(n, 'main').includes(captainBranch)) && noMarkers(n.files['roster.txt']) && count(n.files['roster.txt'], /^Captain:/gm) === 1,
      hint: n => !noMarkers(n.files['roster.txt'])
        ? hint('Open roster.txt. Git marked the two versions with <<<<<<<, ======= and >>>>>>> lines. Keep one Captain line, delete the marker lines and the other Captain line, then save.', 'conflict')
        : hint('roster.txt needs exactly one Captain line. Delete the extra one and save.', 'conflict'),
    },
    {
      label: 'Stage roster.txt and commit the merge',
      test: n => !n.merging && log(n, 'main').includes(captainBranch),
      hint: n => n.conflicts.length
        ? hint("Stage roster.txt. That tells Git you've fixed the conflict.", 'conflict')
        : hint('The conflict is marked as fixed. Now commit to finish the merge.', 'conflict'),
    },
    {
      label: 'Delete the tournament, practice-times and captain branches',
      test: n => log(n, 'main').includes(captainBranch) && !['tournament', 'practice-times', 'captain'].some(b => n.branches.includes(b)),
      hint: n => {
        const left = ['tournament', 'practice-times', 'captain'].filter(b => n.branches.includes(b))
        return hint(`Still there: ${left.join(', ')}. They're all merged into main now, so the normal (safe) delete works.`, 'branch-delete')
      },
    },
  ],
}

// ---------- Unit 4: The Gravel Road Ramblers ----------

const BAND_README = 'THE GRAVEL ROAD RAMBLERS\n\nA four-piece bluegrass band.\n'
const BAND_SETLIST = 'SETLIST\n\n1. Old Mountain Road\n2. Rabbit in the Log\n3. Wildwood Flower\n4. Gravel Road Home\n'
const BAND_SETLIST_WIP = BAND_SETLIST + '5. Blackberry Blossom (new!)\n'
const BAND_TOUR = 'TOUR DATES\n\nMar 14 ... Boise, ID\n'
const BAND_TOUR_2 = BAND_TOUR + 'Mar 21 ... Missoula, MT\n'
const BAND_TOUR_FEST = BAND_TOUR_2 + 'Apr 4 .... Spring Fling Festival, Ogden, UT\n'
const BAND_MERCH = 'MERCH\n\nT-shirt ......... $20\nSticker ......... $3\nVinyl record .... $25\n'
const BAND_POSTER = 'FESTIVAL POSTER\n\nThe Gravel Road Ramblers\nlive at the Spring Fling Festival\nApril 4\n'
const PRICE_COMMIT = 'raise t-shirt price to $40'
const reverted = (n: Snapshot) => n.history.some(h => h.startsWith(`Revert "${PRICE_COMMIT}"`))

export const review4: LevelDef = {
  id: 'review-4', title: 'Unit 4 review', review: true,
  body: "# Unit 4 review: The Gravel Road Ramblers\n\nYou manage the files for **The Gravel Road Ramblers**, a bluegrass band. You were halfway through adding a song to `setlist.txt` when the band texted you a list of problems: the last commit is missing the festival poster and has a typo, and nobody agreed to a $40 t-shirt.\n\n" + NO_COMMANDS,
  setup: async t => {
    await t.init()
    await commitFiles(t, { 'README.md': BAND_README, 'setlist.txt': BAND_SETLIST }, 'add setlist')
    await commitFiles(t, { 'tour.txt': BAND_TOUR, 'merch.txt': BAND_MERCH }, 'add tour dates and merch')
    await t.write('merch.txt', BAND_MERCH.replace('$20', '$40'))
    await t.run(`git commit -am "${PRICE_COMMIT}"`)
    await t.write('tour.txt', BAND_TOUR_2)
    await t.run('git commit -am "add Missoula show"')
    await t.write('tour.txt', BAND_TOUR_FEST)
    await t.run('git commit -am "add festval date"')
    await t.write('poster.txt', BAND_POSTER)
    await t.write('setlist.txt', BAND_SETLIST_WIP)
  },
  goals: [
    {
      label: 'Stash your unfinished changes to setlist.txt',
      test: n => n.stashes > 0,
      hint: hint("Your setlist change isn't ready to commit. Set it aside (stash it) so you have a clean copy to fix things in. You'll bring it back at the end.", 'stash'),
    },
    {
      label: 'Put poster.txt into the last commit ("add festval date") without making a new commit',
      test: (n, s) => n.committed.includes('poster.txt') && n.history.length === s.history.length,
      hint: (n, s) => {
        if (n.history.length > s.history.length) return hint('That made a new commit instead of changing the last one. Undo it with a soft reset (the changes stay staged), then try again.', 'reset')
        if (n.files['poster.txt'] === undefined && n.stashes > 0)
          return hint('poster.txt went into the stash with your setlist change, because it was staged. Bring the stash back, unstage poster.txt, and stash again. Then carry on.', 'stash')
        if (!n.staged.includes('poster.txt')) return hint('Stage poster.txt first. Then redo the last commit so it includes it.', 'amend')
        return hint('poster.txt is staged. Now change the last commit to include it, instead of making a new commit.', 'amend')
      },
    },
    {
      label: 'Fix the last commit\'s message to "add festival date"',
      test: (n, s) => /^add festival date$/i.test(n.history[0] ?? '') && n.history.length === s.history.length,
      hint: (n, s) => n.history.length > s.history.length
        ? hint('That made a new commit. Undo it with a soft reset, then change the last commit\'s message instead.', 'reset')
        : hint('Change the last commit again, this time giving it the message "add festival date".', 'amend'),
    },
    {
      label: 'Show the commit that raised the t-shirt price',
      test: n => n.shown.some(s => s.at >= n.since && s.subject === PRICE_COMMIT),
      hint: n => n.shown.some(s => s.at >= n.since)
        ? hint("That's a different commit. Find the one whose message is about the t-shirt price, and show that one.", 'show')
        : hint('List the commits to find the one that raised the t-shirt price, and note its short ID (the hash). Then show that commit by its ID.', 'show'),
    },
    {
      label: 'Undo the t-shirt price commit, but keep it in the history',
      test: n => reverted(n) && n.history.includes(PRICE_COMMIT),
      hint: n => n.history[0] && !n.history.includes(PRICE_COMMIT)
        ? hint('The price commit is gone from the history, but this step needs it kept, with a new commit that undoes it. ' + restart('Unit 4 review'), 'revert')
        : hint('Make a new commit that does the opposite of the price change, using the price commit\'s ID. That way the history keeps both.', 'revert'),
      onPass: async t => {
        await commitFiles(t, { 'soundcheck.txt': 'testing 1 2\n' }, 'soundcheck 1')
        await commitFiles(t, { 'soundcheck.txt': 'testing 1 2 3\n' }, 'soundcheck 2')
        return 'The drummer just borrowed your laptop and made two "soundcheck" commits on main. See step 6.'
      },
    },
    {
      label: 'Delete the drummer\'s two "soundcheck" commits and soundcheck.txt completely',
      test: n => n.fired[4] !== undefined && reverted(n) && !n.history.some(h => h.startsWith('soundcheck')) && n.files['soundcheck.txt'] === undefined,
      hint: n => n.history.some(h => h.startsWith('soundcheck'))
        ? hint('Move main back two commits, and throw away their changes too. Your setlist changes are safe in the stash.', 'reset')
        : hint('The commits are gone, but soundcheck.txt is still here. Delete it from the Explorer.', 'reset'),
    },
    {
      label: 'Bring your setlist.txt changes back from the stash',
      test: n => n.stashes === 0 && ran(n, /^git\s+stash\s+(pop|apply)\b/) && /Blackberry Blossom/.test(n.files['setlist.txt'] ?? ''),
      hint: n => n.stashes === 0
        ? hint('The stash is empty, and the new song is gone from setlist.txt. ' + restart('Unit 4 review'), 'stash')
        : hint('Take your setlist change back out of the stash, and remove it from the stash list at the same time.', 'stash'),
    },
  ],
}

// ---------- Unit 5 (final project): Ridgeline Outdoor Expo, year two ----------

const EXPO_TRUCKS = "FOOD TRUCKS\n\nRosa's Taco Truck\n"
const SATURDAY_FIX = 'stay open later on Saturday'
const BOOTH_SWAP = 'give booth 3 to Bear Creek Archery'

export const review5: LevelDef = {
  id: 'review-5', title: 'Final project', review: true,
  body: '# Final project: Ridgeline Outdoor Expo, year two\n\nThe expo is back, and bigger. There\'s an unfinished `food-trucks` branch, a `booth-swap` branch that clashes with main, and a new parking plan to add. When it\'s all on main, tag it as the official release.\n\nThis review covers everything. ' + NO_COMMANDS,
  setup: async t => {
    await t.init()
    await commitFiles(t, { 'README.md': EXPO_README, 'vendors.txt': EXPO_VENDORS, 'schedule.txt': EXPO_SCHEDULE }, 'set up the expo')
    await t.run('git switch -c food-trucks')
    await commitFiles(t, { 'food-trucks.txt': EXPO_TRUCKS }, 'start food truck list')
    await t.write('schedule.txt', EXPO_SCHEDULE.replace('Saturday ... 9 AM - 8 PM', 'Saturday ... 9 AM - 9 PM'))
    await t.run(`git commit -am "${SATURDAY_FIX}"`)
    await t.write('food-trucks.txt', EXPO_TRUCKS + 'Big Sky BBQ\n')
    await t.run('git commit -am "add more food trucks"')
    await t.run('git switch main')
    await t.run('git switch -c booth-swap')
    await t.write('vendors.txt', EXPO_VENDORS.replace('Booth 3   Northfork Optics', 'Booth 3   Bear Creek Archery'))
    await t.run(`git commit -am "${BOOTH_SWAP}"`)
    await t.run('git switch main')
    await t.write('vendors.txt', EXPO_VENDORS.replace('Booth 3   Northfork Optics', 'Booth 3   Summit Trail Maps'))
    await t.run('git commit -am "give booth 3 to Summit Trail Maps"')
  },
  goals: [
    {
      label: 'Copy only the "stay open later on Saturday" commit from food-trucks onto main',
      test: n => log(n, 'main').includes(SATURDAY_FIX) && !log(n, 'main').some(m => /food truck/i.test(m)),
      hint: n => {
        if (log(n, 'main').some(m => /food truck/i.test(m)))
          return hint('The unfinished food truck commits ended up on main too. Move main back to the commit it was on before with a hard reset, then copy just the Saturday fix.', 'reset')
        if (n.branch !== 'main') return hint(`You're on ${n.branch ?? 'a commit'}. Switch to main first: the commit gets copied onto the branch you're on.`, 'cherry-pick')
        return hint('List the commits on food-trucks to find the Saturday fix and its ID. Then, on main, copy just that one commit.', 'cherry-pick')
      },
    },
    createBranch('parking'),
    commitNewFileOn('parking', 'parking.txt'),
    mergeBack('parking'),
    {
      label: 'Merge booth-swap into main, fix the conflict in vendors.txt so booth 3 has one vendor, and commit the merge',
      test: n => log(n, 'main').includes(BOOTH_SWAP) && !n.merging && noMarkers(n.files['vendors.txt']) && count(n.files['vendors.txt'], /^Booth 3\b/gm) === 1,
      hint: n => {
        if (!n.merging && log(n, 'main').includes(BOOTH_SWAP))
          return hint("The merge was committed, but vendors.txt still isn't fixed. Keep one Booth 3 line, delete the other one and any <<<<<<<, ======= and >>>>>>> lines, save, and commit again.", 'conflict')
        if (!n.merging) return n.branch !== 'main'
          ? hint(`You're on ${n.branch ?? 'a commit'}. Switch to main first.`, 'conflict')
          : hint('Merge booth-swap into main. Both branches gave booth 3 to a different vendor, so expect a conflict.', 'conflict')
        if (!noMarkers(n.files['vendors.txt']) || count(n.files['vendors.txt'], /^Booth 3\b/gm) !== 1)
          return hint('Open vendors.txt. Keep one Booth 3 line, delete the other one and the <<<<<<<, ======= and >>>>>>> lines, then save.', 'conflict')
        if (n.conflicts.length) return hint("Stage vendors.txt to tell Git you've fixed the conflict.", 'conflict')
        return hint('The conflict is fixed and staged. Now commit to finish the merge.', 'conflict')
      },
    },
    {
      label: 'Delete the parking and booth-swap branches (keep food-trucks: it isn\'t finished)',
      test: n => log(n, 'main').includes(BOOTH_SWAP) && !n.branches.includes('parking') && !n.branches.includes('booth-swap'),
      hint: n => hint(`Still there: ${['parking', 'booth-swap'].filter(b => n.branches.includes(b)).join(', ')}. Both are merged into main, so the normal (safe) delete works.`, 'branch-delete'),
    },
    {
      label: 'Tag the finished main as v1.0 with an annotated tag',
      test: n => n.annotatedTags.includes('v1.0') && n.tagged['v1.0'] === log(n, 'main')[0],
      hint: n => {
        if (n.tags.includes('v1.0') && !n.annotatedTags.includes('v1.0')) return hint('v1.0 is a lightweight tag. Delete it and make an annotated one, which has a message.', 'annotated-tag')
        if (n.tags.includes('v1.0')) return hint('v1.0 points at an older commit. Delete it and tag the newest commit on main.', 'annotated-tag')
        return hint('On main, make an annotated tag named v1.0. Annotated tags need a message.', 'annotated-tag')
      },
    },
  ],
}
