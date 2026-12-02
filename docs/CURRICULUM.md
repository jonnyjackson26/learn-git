# Curriculum

30 levels in 6 units, all set in The Brick Oven pizza restaurant. Each unit starts from where the previous one ended.
Everything runs locally on isomorphic-git (v1.42). Remotes (clone/push/pull) are on hold, because isomorphic-git
can only reach a remote over HTTP, which would need a server.

Levels are defined in `src/content/levels.ts` (the `units` array) with their text in `src/content/levels/NN-*.md`.
Progress is saved by level id, so levels can be added anywhere. A review level ends each unit (see `docs/REVIEWS.md`).

| Unit | Levels | Teaches |
|------|--------|---------|
| 1. Getting started | 0–5 | init, what a repo is, add, commit, log |
| 2. The everyday workflow | 6–12 | the three-step workflow, staging several files, modified vs untracked, restore, diff / diff --staged, unstaging, .gitignore |
| 3. Branching & merging | 13–19 | branches and HEAD, branch / switch / switch -c, committing on a branch, fast-forward merge, merge commit, branch -d / -D, merge conflicts (resolve, add, commit, merge --abort) |
| 4. Undoing & time travel | 20–25 | show (hashes, HEAD~n, rev:file), detached HEAD, commit --amend, revert, reset --soft/--mixed/--hard, stash / stash pop |
| 5. Cherry-pick & tags | 26–28 | cherry-pick, lightweight tags, annotated tags, tagging old commits, tag -d |
| 6. Final project | 29 | open a second location: branch, commit, merge, a conflict, delete branches, annotated tag. No step-by-step commands |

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
