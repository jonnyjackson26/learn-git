# Merge conflicts

Two managers changed the price of the Pepperoni at the same time:

- On `main`: raised to **$15**
- On `price-update`: raised to **$16**

Git can merge changes to *different* lines on its own. When both branches change the *same* line, though, git can't know which version is right, so it asks you. That's a **[merge conflict](term:merge-conflict)**.

```
git merge price-update
```

Git stops with `CONFLICT (content): Merge conflict in menu.txt`. Open `menu.txt` and you'll find:

```
<<<<<<< main
Pepperoni .......... $15
=======
Pepperoni .......... $16
>>>>>>> price-update
```

These lines are [conflict markers](term:conflict-markers). Everything between `<<<<<<<` and `=======` is your version (`main`). Everything between `=======` and `>>>>>>>` is the incoming version (`price-update`).

The managers agreed on **$16**. To [resolve the conflict](term:resolve):

1. Edit the file so it says what it should, with exactly one Pepperoni line. Delete all three marker lines.
2. Save, then mark the conflict resolved by staging the file: `git add menu.txt`
3. Finish the merge: `git commit` (no `-m` needed, git already has a message ready)

{{demo resolve-conflict | Delete the markers and the version you don't want, then save}}


Run [`git status`](term:git-status) at any point to see where you are.

> Want to back out? `git merge --abort` puts everything back to how it was before the merge.
