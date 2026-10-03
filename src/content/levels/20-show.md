# Inspect an old commit

Every commit has a **hash**, a long ID like `3f9a2c1e…`. You usually only need the first 7 characters. To list your commits with their short hashes:

```
git log --oneline
```

Find the commit `update sunday hours` and copy its hash (select it in the terminal and copy it). Then look inside the commit:

```
git show <hash>
```

You'll see who made the commit, when, its message, and a **diff** of exactly what it changed.

You don't always need a hash. Git understands names relative to where you are:

- `HEAD` is the commit you're on
- `HEAD~1` is the one before it (its parent)
- `HEAD~2` is two commits back, and so on

```
git show HEAD~1
```
