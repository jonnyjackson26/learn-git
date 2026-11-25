# Pick one commit: cherry-pick

The `summer-menu` branch has three commits:

1. `start the summer menu`
2. `add holiday closures` (a note in `hours.txt`)
3. `add summer drinks`

The summer menu isn't ready, but the holidays are coming up and the closure notice needs to go out **now**. Merging would bring in all three commits. You only want the middle one.

[`git cherry-pick`](term:git-cherry-pick) copies a single commit onto the branch you're on. Find its hash:

```
git log --oneline summer-menu
```

Then, on `main`, copy the `add holiday closures` commit:

```
git cherry-pick <hash>
```

`hours.txt` now has the holiday note, and `summer.txt` is still not on `main`. In the Graph you'll see a new commit on `main` with the same message. It has the same change but a new hash, because it's a copy.
