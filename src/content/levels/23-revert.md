# Undo a commit safely: revert

A few commits ago someone raised the pepperoni and supreme prices by $10. That was a mistake. Since then, another commit added catering info, which you want to keep.

[`git revert`](term:git-revert) undoes a commit by making a **new commit that does the opposite**. History isn't rewritten: the bad commit stays, and the fix is added on top. This makes revert the safe choice for commits other people already have.

Find the hash of `raise pepperoni and supreme prices`:

```
git log --oneline
```

Then revert it:

```
git revert <hash>
```

Check `menu.txt`: the prices are back. `catering.txt` is still there, and `git log --oneline` shows a new commit, `Revert "raise pepperoni and supreme prices"`, on top.
