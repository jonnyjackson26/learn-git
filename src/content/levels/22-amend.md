# Fix the last commit

You just committed the new lunch special, and spotted two mistakes:

1. The message says `add lunch speical`.
2. You forgot to include `lunch-hours.txt`.

You could make another commit, but that would leave a messy history behind. Instead you can **amend** the last commit, which replaces it with a corrected version.

Stage the forgotten file, then amend with the right message:

```
git add lunch-hours.txt
git commit --amend -m "add lunch special"
```

Run `git log --oneline`: there's still only one lunch commit, now with the right message and both files.

Without `-m`, `git commit --amend` keeps the old message and just adds whatever you've staged.

> **Only amend commits you haven't shared yet.** Amending [rewrites history](term:rewriting-history): it creates a brand-new commit with a different hash. If someone else already has the old one, your histories won't match anymore.
