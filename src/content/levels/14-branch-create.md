# Create and switch branches

The chef wants to try out some fall specials. Customers shouldn't see them until they're ready, so you'll work on them in a new branch.

Create the branch:

```
git branch fall-specials
```

Run `git branch` again. `fall-specials` is in the list, but the `*` is still on `main`. Creating a branch doesn't move you onto it. To move, **[switch](term:git-switch)** to it:

```
git switch fall-specials
```

The branch name in the [status bar](term:status-bar) at the bottom-left now says `fall-specials`.

{{image branch-statusbar-main | Before: on `main`}}
{{image branch-statusbar-fall-specials | After `git switch fall-specials`}}


**Shortcut:** `git switch -c fall-specials` creates the branch and switches to it in one step. You'll also see [`git checkout -b fall-specials`](term:git-checkout) in older tutorials. It does the same thing.
