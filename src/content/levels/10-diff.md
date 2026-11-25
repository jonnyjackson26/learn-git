# See what changed

`location.txt` was just edited — someone added a note about delivery. Before you stage anything, take a look at exactly what changed:

```
git diff
```

The output is called a [diff](term:diff). Lines starting with `-` were removed, lines starting with `+` were added. [`git diff`](term:git-diff) compares your working directory to the staging area.

Now stage the file:

```
git add location.txt
```

Run `git diff` again — nothing shows up! That's because plain `git diff` only shows *unstaged* changes. To see what's staged and ready to be committed, add `--staged`:

```
git diff --staged
```
