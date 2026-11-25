# Merge a branch

The fall specials are ready to launch. To bring a branch's commits into another branch, you **[merge](term:git-merge)** it.

You merge *into* the branch you're on, so first make sure you're on `main` (you are). Then merge:

```
git merge fall-specials
```

Git says **[Fast-forward](term:fast-forward)**. Since `fall-specials` split off, `main` hasn't had any new commits. So git doesn't need to combine anything. It moves the `main` label forward to the same commit as `fall-specials`.

Check your history:

```
git log --oneline
```

The newest commit now shows `(HEAD -> main, fall-specials)`: both branches point at the same commit. And `specials.txt` is now on `main`.
