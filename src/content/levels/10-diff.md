# See what changed

`location.txt` was just edited. Someone changed the address, removed the note about parking, and added a note about delivery. Before you stage anything, take a look at exactly what changed:

```
git diff
```

The output is called a [diff](term:diff). [`git diff`](term:git-diff) compares your working directory to the staging area.

The first three lines are a header. They tell you which file is being compared. They are not changes:

- `diff --git a/location.txt b/location.txt`: the file being compared. `a/` is the old version and `b/` is the new version.
- `--- a/location.txt`: lines from the old version will be marked with `-`.
- `+++ b/location.txt`: lines from the new version will be marked with `+`.

Below the header are the file's lines:

- **Red** lines starting with `-` were removed.
- **Green** lines starting with `+` were added.
- Lines with no symbol didn't change. They're shown so you can see where the changes are.

A changed line shows up as both: the old version in red, then the new version in green. Look at the address line to see this.

Now stage the file:

```
git add location.txt
```

Run `git diff` again. Nothing shows up! That's because plain `git diff` only shows *unstaged* changes. To see what's staged and ready to be committed, add `--staged`:

```
git diff --staged
```
