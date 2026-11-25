# When branches diverge

This time both branches have moved on since they split. They have [diverged](term:diverge):

- On `desserts`, someone added tiramisu to `menu.txt`.
- On `main`, the restaurant now stays open until 11 PM on weekends (`hours.txt`).

Look at the **Graph**: the two lines split apart. A fast-forward isn't possible now, because each branch has a commit the other doesn't.

Merge anyway:

```
git merge desserts
```

Git combines the two sets of changes and records the result in a new **[merge commit](term:merge-commit)**. A merge commit has *two* [parents](term:parent), one from each branch. In the Graph you'll see the two lines join back together.

{{image merge-graph-before | Before: the branches have split}}
{{image merge-graph-after | After: a merge commit joins them}}


Open `menu.txt` and `hours.txt`: `main` now has both the tiramisu and the later weekend hours.

> On your own computer, `git merge` opens a text editor so you can edit the merge commit's message. Here it uses the default message: `Merge branch 'desserts' into main`.
