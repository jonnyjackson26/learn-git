# Clean up old branches

Once a branch has been merged, its commits are safely part of `main`, so you can delete the branch. This only removes the label, not the commits.

`fall-specials` and `desserts` are both merged. Delete them:

```
git branch -d fall-specials desserts
```

There's also a `pineapple` branch where someone tried out a Hawaiian pizza. The chef said no. Try to delete it the same way:

```
git branch -d pineapple
```

Git refuses: **the branch is not fully merged**. `pineapple` has a commit that isn't on any other branch, and deleting the branch would lose it. This check protects you from deleting work by accident.

If you're sure you want to throw the work away, use a capital `-D` to force it:

```
git branch -D pineapple
```
