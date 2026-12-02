# Curriculum

34 levels in 5 units. The lessons are set in The Brick Oven pizza restaurant, and each unit starts from where the previous one ended.
Each unit ends with a review: a different made-up business, numbered steps, no commands, and a Hint button (see `docs/REVIEWS.md`).
Everything runs locally on isomorphic-git (v1.42). Remotes (clone/push/pull) are on hold, because isomorphic-git
can only reach a remote over HTTP, which would need a server.

Lessons are defined in `src/content/levels.ts` (the `units` array) with their text in `src/content/levels/NN-*.md`.
Reviews are in `src/content/reviews.ts`. Progress is saved by level id, so levels can be added anywhere, but an id must never change.

| Unit | Levels | Teaches | Review |
|------|--------|---------|--------|
| 1. Getting started | 0–6 | init, what a repo is, add, commit, log | Ridgeline Outdoor Expo: init, stage, commit, log |
| 2. The everyday workflow | 7–14 | the three-step workflow, staging several files, modified vs untracked, restore, diff / diff --staged, unstaging, .gitignore | Rosa's Taco Truck: init, .gitignore, unstage, edit and commit, then a scripted bad edit to diff and restore |
| 3. Branching & merging | 15–22 | branches and HEAD, branch / switch / switch -c, committing on a branch, fast-forward merge, merge commit, branch -d / -D, merge conflicts (resolve, add, commit, merge --abort) | Cedar Valley Hawks: branch, fast-forward, merge commit, conflict, delete branches |
| 4. Undoing & time travel | 23–29 | show (hashes, HEAD~n, rev:file), detached HEAD, commit --amend, revert, reset --soft/--mixed/--hard, stash / stash pop | The Gravel Road Ramblers: stash, amend, show, revert, then scripted junk commits to reset, stash pop |
| 5. Cherry-pick & tags | 30–33 | cherry-pick, lightweight tags, annotated tags, tagging old commits, tag -d | Final project, Ridgeline Outdoor Expo year two: cherry-pick, branch, merge, conflict, delete branches, annotated tag |

## Engine notes (`src/gitShell.ts`)

- **Merge conflicts** use `merge({ abortOnConflict: false })`, which leaves conflict markers. isomorphic-git doesn't
  record the merge in progress, so the shell writes `MERGE_HEAD` / `MERGE_MSG`, plus its own `LG_CONFLICTS`
  (files not yet `git add`ed) and `LG_MERGE_NEW`. `commitAll` finishes the merge with two parents. `merge --abort`
  uses `abortMerge`.
- **Revert** isn't in isomorphic-git. The shell writes a commit whose parent is the commit being reverted and whose
  tree is that commit's parent, then cherry-picks it. That's a real three-way revert.
- **Reset** is `writeRef`, plus resetting the index (mixed), plus a force checkout (hard).
- **Log** uses its own `history()`, because isomorphic-git's log repeats commits reachable through both sides of a merge.
- Revisions accept hashes, branches, tags, `HEAD~n` and `HEAD^`.

## Testing levels

Each level was checked by running its setup and a scripted solution in Node: isomorphic-git on the real filesystem,
with `src/fs.ts` swapped out. Every goal passed, and no goal was already met at the start of its level.

## Later

- Remotes: a simulated in-browser `origin` with a scripted teammate (fetch, pull, push, rejected push).
- Interactive rebase isn't available in isomorphic-git.
