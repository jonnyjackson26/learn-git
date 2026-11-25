# Rewind with reset

You made two throwaway commits while testing: `test commit 1` and `test commit 2`. Nobody else has seen them, so you can just erase them.

[`git reset`](term:git-reset) moves your branch back to an earlier commit. Its mode says what happens to the changes from the commits you undo:

| Mode | Commits | Staging area | Your files |
|------|---------|--------------|------------|
| `--soft` | undone | changes kept, **staged** | kept |
| `--mixed` (default) | undone | changes kept, **unstaged** | kept |
| `--hard` | undone | wiped | **wiped** |

First, undo the last commit but keep its changes:

```
git reset --soft HEAD~1
```

`git log --oneline` shows `test commit 2` is gone, but `git status` shows its change is still staged. It's ready to commit again if you want it.

You don't. Throw away everything back to before the tests:

```
git reset --hard HEAD~1
```

`test.txt` is gone, and so are both test commits.

> **`--hard` permanently deletes uncommitted work.** Also, never reset commits you've already shared. Use `git revert` for those.
