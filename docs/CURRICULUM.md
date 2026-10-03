# Curriculum plan

Levels 0–12 are done: init, staging, commits, log, the three-step workflow, restore, diff, unstage and .gitignore.
The rest stays in The Brick Oven story and only uses what isomorphic-git (v1.42) can do in the browser.

Order: **Branches → Undo → (later) Remotes**.

## Unit 3: Branches

| # | Level | Story | Goals | Engine work |
|---|-------|-------|-------|-------------|
| 13 | What is a branch? | Read the `main` label in the Graph | run `git branch` | none |
| 14 | Create and switch | Start working on fall specials | `git switch -c fall-specials` (on that branch) | none |
| 15 | Commit on a branch | Add `specials.txt`, switch to `main` and watch the file disappear | commit on `fall-specials`, then switch back to `main` | none |
| 16 | Fast-forward merge | Specials are ready to launch | `main` contains the specials commit | the merge output should say `Fast-forward` |
| 17 | Divergent history | Hours change on `main` while desserts change on a branch | a merge commit with 2 parents | check that the Graph draws the merge lanes |
| 18 | Clean up | The branch is merged | `git branch -d` | refuse to delete an unmerged branch (`isDescendent`) |
| 19 | Merge conflict | Two branches set different Margherita prices | resolve the markers, `git add`, `git commit` | `merge({abortOnConflict:false})`, track the merge state (our own MERGE_HEAD), commit with 2 parents, `merge --abort` (`abortMerge`), show "both modified" in status and Source Control |

## Unit 4: Going back in time

| # | Level | Story | Goals | Engine work |
|---|-------|-------|-------|-------------|
| 20 | Inspect a commit | What changed in "update sunday hours"? | `git show <hash>` | `show` prints the diff against its parent |
| 21 | Detached HEAD | Look at the menu as it was before | `git checkout <hash>`, then `git switch main` | status says "HEAD detached at …", and so does the Graph |
| 22 | Amend | Typo in the last commit message, or a forgotten file | `git commit --amend` | the native `commit({amend:true})` |
| 23 | Revert | A bad price change was committed | `git revert <hash>` creates a new commit | **not native**: build it from the parent's blobs for the files that changed. Simple cases only |
| 24 | Reset | Throw away the last commit(s) | `reset --soft HEAD~1`, then `reset --hard` | `writeRef` + `checkout({force})`, parse `HEAD~n` |
| 25 | Stash | You're halfway through an edit when an urgent hours fix comes in | `stash`, fix and commit, `stash pop` | the native `stash` (push/pop/list/drop) |

Possible extra: `cherry-pick` (native) to copy one fix onto another branch.

## Capstone (26)

"Open a second location": no step-by-step instructions. Branch, edit several files, hit a conflict, merge, and tag `v1.0`.

## Later: Remotes

On hold. isomorphic-git only talks to remotes over HTTP, so it would need a server or CORS proxy. If we come back to it, a simulated in-browser `origin` with a scripted teammate would keep the app offline.

## Cross-cutting tasks

- Level setups need a `branch` + `commit` helper that can build branched histories (`SetupTools.branch` exists already).
- Snapshot already has `branch`, `branches`, `merges` and `tags`. It still needs `detached`, `mergeInProgress`, `conflicted` and `stashCount` so that goals can test them.
- Update `help` and `help.md` as commands are added (also listed in TODO.md).
