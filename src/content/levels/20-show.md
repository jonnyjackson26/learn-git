# Inspect an old commit

Every commit has a **hash**, a long ID like `3f9a2c1e…`. You usually only need the first 7 characters. To list your commits with their short hashes:

```
git log --oneline
```

Find the commit `update sunday hours` and copy its hash by selecting it with your mouse. In a terminal, selecting text copies it. (**Ctrl+C** doesn't copy in a terminal: it cancels whatever you're typing.)

Then type [`git show `](term:git-show), paste the hash with **Ctrl+V** or a right-click, and press Enter to look inside the commit:

```
git show <hash>
```

`<hash>` is a [placeholder](term:placeholder): it stands for the hash you pasted, so don't type the angle brackets.

You'll see who made the commit, when, its message, and a **diff** of exactly what it changed.

You don't always need a hash. Git understands [names relative to where you are](term:relative-refs):

- `HEAD` is the commit you're on
- `HEAD~1` is the one before it (its parent)
- `HEAD~2` is two commits back, and so on

```
git show HEAD~1
```
