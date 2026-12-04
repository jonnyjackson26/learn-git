import { levels } from './levels'

/**
 * HOW DEFINITIONS WORK
 *  - Each entry below shows up in the Definitions tab, grouped by category, A–Z within each.
 *  - Link a term from a level's markdown with  [any text](term:ID)  where ID is the entry's `id`.
 *    Link each term only once in the whole course: at its first mention.
 *  - `def` is markdown (inline only): `code`, **bold**, *italic*.
 *  - In a lesson, hovering a term link shows its definition; clicking a non-IDE term pins that popover open.
 *  - `spotlight` (IDE parts) adds a "Show me" button that highlights those elements like the tour, and makes
 *    clicking the term in a lesson highlight them too (those links get a crosshair icon instead of a book).
 *  In development, the console warns about terms that are never linked, linked twice, or unknown.
 */

export type Category = 'ide' | 'concept' | 'command' | 'general'

import { MOD } from '../platform'

export interface Term {
  id: string
  term: string
  category: Category
  def: string
  /** CSS selectors to highlight for "Show me" */
  spotlight?: string[]
}

export const categories: { id: Category; title: string }[] = [
  { id: 'ide', title: 'The IDE' },
  { id: 'concept', title: 'Git concepts' },
  { id: 'command', title: 'Git commands' },
  { id: 'general', title: 'General tech' },
]

export const terms: Term[] = [
  // ---------- The IDE ----------
  { id: 'ide', term: 'IDE', category: 'ide',
    def: 'An IDE (integrated development environment) is an app for writing code that puts your files, an editor and a terminal in one window. VS Code is a popular one, and this site is made to look like it.' },
  { id: 'terminal', term: 'Terminal', category: 'ide', spotlight: ['.panel'],
    def: 'The box at the bottom where you type commands and press Enter to run them. Here it only runs git commands, plus `help`, `tour`, `clear` and `continue`.' },
  { id: 'source-control', term: 'Source Control panel', category: 'ide', spotlight: ['.pane-scm'],
    def: 'The middle section of the left sidebar. It shows what git sees: which files changed, which are staged, and a box for writing a commit message.' },
  { id: 'explorer', term: 'Explorer', category: 'ide', spotlight: ['.pane-files'],
    def: 'The list of your project’s files and folders at the top of the left sidebar. Click a file to open it, or right-click for New File, Rename and Delete.' },
  { id: 'graph', term: 'Graph', category: 'ide', spotlight: ['.pane-graph'],
    def: 'A picture of your commit history at the bottom of the left sidebar. Each dot is a commit, and labels show where branches and tags point. It stays empty until your first commit.' },
  { id: 'editor', term: 'Editor', category: 'ide', spotlight: ['.tabs', '.crumbs', '.editor-area'],
    def: 'The large area in the middle where an open file’s contents appear, and where you type to change them.' },
  { id: 'tab', term: 'Tab', category: 'ide', spotlight: ['.tabs'],
    def: 'Each open file gets a tab along the top of the editor. Click a tab to switch to it. A dot (●) on a tab means that file has unsaved changes.' },
  { id: 'status-bar', term: 'Status bar', category: 'ide', spotlight: ['.statusbar'],
    def: 'The thin bar along the bottom of the window. Its left side shows the branch you’re on.' },
  { id: 'save', term: 'Save (unsaved changes)', category: 'ide',
    def: `Saving (**${MOD}+S**) writes your edits from the editor into the file. Git only sees saved changes, so while a tab shows a dot (●), git can’t see those edits yet.` },

  // ---------- Git concepts ----------
  { id: 'git', term: 'git', category: 'concept',
    def: 'A version control system: it records the history of your project’s files so you can see what changed, go back in time, and work on several things at once.' },
  { id: 'repository', term: 'Repository (repo)', category: 'concept',
    def: 'A project folder that git is tracking. It holds your files plus the full history of every commit, stored in the `.git` folder.' },
  { id: 'git-folder', term: '.git folder', category: 'concept',
    def: 'The hidden folder where git stores everything: every commit, every branch, and its settings. Deleting it turns your project back into a plain folder with no history.' },
  { id: 'untracked', term: 'Untracked (U)', category: 'concept',
    def: 'A file git has never been told about. It exists in your folder but isn’t in any commit yet. `git add` starts tracking it.' },
  { id: 'tracked', term: 'Tracked', category: 'concept',
    def: 'A file git already knows about because it has been staged or committed before. Git watches tracked files for changes.' },
  { id: 'added', term: 'Added (A)', category: 'concept',
    def: 'A new file that has been staged, so it will be in the next commit for the first time.' },
  { id: 'modified', term: 'Modified (M)', category: 'concept',
    def: 'A tracked file that has changed since the last commit.' },
  { id: 'stage', term: 'Stage', category: 'concept',
    def: 'To mark a file’s current changes to go into your next commit, with `git add` or the **+** button in Source Control.' },
  { id: 'staging-area', term: 'Staging area', category: 'concept',
    def: 'The waiting room for your next commit: the changes you’ve staged. `git commit` saves everything in it, and nothing else.' },
  { id: 'commit', term: 'Commit', category: 'concept',
    def: 'A saved snapshot of your project at one moment, with a message saying what changed. Your history is a chain of commits you can look back at or return to.' },
  { id: 'commit-message', term: 'Commit message', category: 'concept',
    def: 'A short note saved with every commit that says what changed. In `git commit -m "add menu"`, the text in quotes (`add menu`) is the message.' },
  { id: 'history', term: 'Commit history', category: 'concept',
    def: 'The list of every commit in your project, newest first. See it with `git log` or in the Graph.' },
  { id: 'hash', term: 'Hash', category: 'concept',
    def: 'The unique ID of a commit: a long string of letters and numbers like `3f9a2c1e…`. The first 7 characters are usually enough to refer to it.' },
  { id: 'working-directory', term: 'Working directory', category: 'concept',
    def: 'Your project’s files as they are right now on your computer, including edits you haven’t staged or committed.' },
  { id: 'diff', term: 'Diff', category: 'concept',
    def: 'Shows exactly what changed between two versions of a file. Lines starting with `-` (red) were removed, and lines starting with `+` (green) were added. A changed line shows up as both: the old version in red, then the new version in green. The `diff --git`, `---` and `+++` lines at the top are a header naming the file being compared (`a/` is the old version, `b/` is the new one), not changes.' },
  { id: 'gitignore', term: '.gitignore', category: 'concept',
    def: 'A file listing paths git should ignore. Ignored files never show up as untracked, and `git add .` skips them. Useful for secrets and files you don’t want in history.' },
  { id: 'branch', term: 'Branch', category: 'concept',
    def: 'A separate line of work, so you can make commits without affecting other branches. Under the hood it’s a label pointing at a commit, and it moves forward each time you commit on it.' },
  { id: 'main', term: 'main', category: 'concept',
    def: 'The branch every new repository starts with. It usually holds the official version of the project.' },
  { id: 'head', term: 'HEAD', category: 'concept',
    def: 'Means “where you are right now.” It usually points at the branch you’re on, and that’s where your next commit goes.' },
  { id: 'fast-forward', term: 'Fast-forward', category: 'concept',
    def: 'A merge where the branch you’re on has no new commits of its own, so git just moves its label forward to the other branch’s commit. No merge commit is needed.' },
  { id: 'diverge', term: 'Diverge', category: 'concept',
    def: 'Two branches have diverged when each has commits the other doesn’t. Merging them takes a merge commit.' },
  { id: 'merge-commit', term: 'Merge commit', category: 'concept',
    def: 'A commit that joins two branches. Unlike a normal commit, it has two parents, one from each branch.' },
  { id: 'parent', term: 'Parent commit', category: 'concept',
    def: 'The commit that came just before another one. Most commits have one parent; merge commits have two.' },
  { id: 'merge-conflict', term: 'Merge conflict', category: 'concept',
    def: 'Happens when two branches changed the same lines differently. Git can’t tell which version is right, so it stops the merge and asks you to choose.' },
  { id: 'conflict-markers', term: 'Conflict markers', category: 'concept',
    def: 'The lines `<<<<<<<`, `=======` and `>>>>>>>` that git adds to a file during a merge conflict. They surround the two competing versions; delete them once you’ve picked one.' },
  { id: 'resolve', term: 'Resolve a conflict', category: 'concept',
    def: 'Edit the file so it says what it should and delete the conflict markers. Then run `git add` on the file and `git commit` to finish the merge.' },
  { id: 'relative-refs', term: 'Relative names (HEAD~1)', category: 'concept',
    def: 'A way to name a commit by counting back from HEAD. `HEAD~1` is the commit before the current one, `HEAD~2` is two before it, and so on.' },
  { id: 'detached-head', term: 'Detached HEAD', category: 'concept',
    def: 'HEAD points straight at a commit instead of at a branch, usually after `git checkout <hash>`. New commits here don’t belong to any branch; run `git switch main` to get back.' },
  { id: 'rewriting-history', term: 'Rewriting history', category: 'concept',
    def: 'Replacing commits that already exist, as `git commit --amend` and `git reset` do. Fine for commits only you have, but it causes problems for anyone who already has the old ones.' },
  { id: 'tag', term: 'Tag', category: 'concept',
    def: 'A permanent name for one commit, like `v1.0`. Unlike a branch, a tag never moves.' },
  { id: 'lightweight-annotated', term: 'Lightweight vs. annotated tag', category: 'concept',
    def: 'A lightweight tag is just a name for a commit. An annotated tag (`git tag -a`) also stores who made it, when, and a message, which makes it better for real releases.' },
  { id: 'release', term: 'Release (version)', category: 'concept',
    def: 'A version of a project that’s ready to hand out, usually named with a number like `v1.0`. Tags mark the commit for each release.' },

  // ---------- Git commands ----------
  { id: 'git-init', term: 'git init', category: 'command',
    def: 'Creates a new repository in the current folder by adding a `.git` folder. You only do this once per project.' },
  { id: 'git-add', term: 'git add', category: 'command',
    def: 'Stages changes for the next commit. `git add menu.txt` stages one file, listing several names stages them together, and `git add .` stages everything in the current folder.' },
  { id: 'git-commit', term: 'git commit', category: 'command',
    def: 'Saves everything in the staging area as a new commit. `-m "message"` sets the message, `-a` first stages every tracked file you changed, and `--amend` replaces the last commit.' },
  { id: 'git-log', term: 'git log', category: 'command',
    def: 'Lists your commit history, newest first, with each commit’s hash, author, date and message. `--oneline` shows one short line per commit.' },
  { id: 'git-status', term: 'git status', category: 'command',
    def: 'Shows where you are: your branch, what’s staged, what’s changed but not staged, untracked files, and whether you’re in the middle of a merge.' },
  { id: 'git-restore', term: 'git restore', category: 'command',
    def: '`git restore <file>` throws away unstaged edits, putting the file back to its last staged or committed version. `git restore --staged <file>` unstages it and leaves your edits alone.' },
  { id: 'git-diff', term: 'git diff', category: 'command',
    def: 'Shows changes you haven’t staged yet. `git diff --staged` shows changes that are staged and ready to commit.' },
  { id: 'git-branch', term: 'git branch', category: 'command',
    def: 'Lists branches, with `*` marking the one you’re on. `git branch <name>` creates one, `-d` deletes a merged branch, and `-D` force-deletes one that isn’t merged.' },
  { id: 'git-switch', term: 'git switch', category: 'command',
    def: 'Moves you to another branch and changes your files to match it. `-c` creates the branch first.' },
  { id: 'git-checkout', term: 'git checkout', category: 'command',
    def: 'The older command for switching branches (`-b` creates one first). Given a hash or tag instead, it takes you to that commit in a detached HEAD state.' },
  { id: 'git-merge', term: 'git merge', category: 'command',
    def: 'Brings another branch’s commits into the branch you’re on, by fast-forwarding or with a merge commit. `--abort` cancels a merge that hit a conflict.' },
  { id: 'git-show', term: 'git show', category: 'command',
    def: 'Shows one commit’s author, date, message and diff. Works with a hash, a tag, or names like `HEAD~1`.' },
  { id: 'git-revert', term: 'git revert', category: 'command',
    def: 'Undoes a commit by adding a new commit that does the opposite. History isn’t rewritten, so it’s safe for commits others already have.' },
  { id: 'git-reset', term: 'git reset', category: 'command',
    def: 'Moves your branch back to an earlier commit. `--soft` keeps the undone changes staged, `--mixed` (the default) keeps them unstaged, and `--hard` deletes them.' },
  { id: 'git-stash', term: 'git stash', category: 'command',
    def: 'Saves your uncommitted changes and gives you a clean working directory. `git stash list` shows them, `pop` re-applies the latest and deletes it, and `apply` re-applies it but keeps a copy.' },
  { id: 'git-cherry-pick', term: 'git cherry-pick', category: 'command',
    def: 'Copies one commit from another branch onto the branch you’re on. The copy has the same changes but a new hash.' },
  { id: 'git-tag', term: 'git tag', category: 'command',
    def: 'Lists tags, or with a name (`git tag v1.0`) tags the current commit. `-a` with `-m` makes an annotated tag, and `-d` deletes one.' },

  // ---------- General tech ----------
  { id: 'command', term: 'Command', category: 'general',
    def: 'An instruction you type in the terminal and run by pressing Enter. Git commands all start with `git`, like `git init`.' },
  { id: 'flag', term: 'Flag (option)', category: 'general',
    def: 'An extra setting added to a command, starting with `-` or `--`. In `git commit -m "fix"`, `-m` is a flag meaning “here’s the message.”' },
  { id: 'directory', term: 'Directory', category: 'general',
    def: 'Another word for folder.' },
  { id: 'hidden', term: 'Hidden file or folder', category: 'general',
    def: 'A file or folder whose name starts with a dot, like `.git`. Many file browsers hide these by default, but this Explorer shows them.' },
  { id: 'metadata', term: 'Metadata', category: 'general',
    def: 'Data about other data. For git, that’s things like who made each commit, when, and its message.' },
  { id: 'path', term: 'Path', category: 'general',
    def: 'Where a file lives, written as folder names separated by `/`. A file in the root is just its name (`secret-ingredient.txt`); one inside a `notes` folder is `notes/todo.txt`.' },
  { id: 'root', term: 'Root (project root)', category: 'general',
    def: 'The top-level folder of your project, which holds everything else. In the Explorer, it’s the files that aren’t inside any folder.' },
  { id: 'placeholder', term: 'Placeholder (<hash>)', category: 'general',
    def: 'Text in angle brackets, like `<hash>`, means “put a real value here.” Replace the whole thing, brackets included: `git show <hash>` becomes something like `git show 3f9a2c1`.' },
]

/** level index where each term is linked; only used for the dev-mode checks below */
const introducedIn: Record<string, number> = {}
levels.forEach((l, i) => {
  for (const m of l.body.matchAll(/\]\(term:([\w-]+)\)/g)) {
    const id = m[1]
    if (import.meta.env.DEV) {
      if (!terms.some(t => t.id === id)) console.warn(`definitions: level ${i} links unknown term '${id}'`)
      else if (id in introducedIn) console.warn(`definitions: term '${id}' is linked in level ${introducedIn[id]} and again in level ${i}`)
    }
    if (!(id in introducedIn)) introducedIn[id] = i
  }
})
if (import.meta.env.DEV) for (const t of terms) if (!(t.id in introducedIn)) console.warn(`definitions: term '${t.id}' is never linked from a level`)
