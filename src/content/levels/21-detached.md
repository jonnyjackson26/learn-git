# Time travel: detached HEAD

You can go back and look at your whole project as it was at any commit.

Find the hash of the `add menu` commit with `git log --oneline`, then check it out:

```
git checkout <hash>
```

Look at the Explorer: `hours.txt` and `location.txt` are gone, because they didn't exist yet when this commit was made.

Git warns you that you're in a **[detached HEAD](term:detached-head)** state. Normally HEAD points at a branch. Now it points straight at a commit. You can look around and even make commits, but they won't belong to any branch, so they're easy to lose. The status bar shows this too.

{{image detached-before | On `main`}}
{{image detached-after | After checking out `add menu`: detached HEAD}}


Go back to the present:

```
git switch main
```

All your files come back.

> Only want to see one old file, not the whole project? `git show <hash>:menu.txt` prints just that file.
