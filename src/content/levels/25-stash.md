# Stash it for later

You're halfway through adding a Buffalo Chicken pizza to `menu.txt` (look, there's no price yet) when the owner runs in: **the address is wrong!** It should be 125 Main Street, not 123.

Your menu edit isn't ready to commit. **[Stash](term:git-stash)** it, which saves your uncommitted changes and gives you a clean working directory:

```
git stash
```

`menu.txt` is back to its last committed version. Your edit is safely stored. See it with `git stash list`.

Now make the urgent fix. Edit `location.txt` to say `125 Main Street`, save, and commit:

```
git commit -am "fix address"
```

(`-a` stages every tracked file you changed, so you can skip `git add`.)

Finally, bring your unfinished work back:

```
git stash pop
```

Your Buffalo Chicken line is back in `menu.txt`, ready for you to finish.

> `git stash pop` applies the stash and deletes it. `git stash apply` applies it but keeps a copy in the stash list.
