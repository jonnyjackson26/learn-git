# Commit on a branch

You're on the `fall-specials` branch, and the chef has written up `specials.txt`. Commit it here:

```
git add specials.txt
git commit -m "add fall specials"
```

Look at the **Graph**: `fall-specials` is now one commit ahead of `main`.

Now switch back to `main`:

```
git switch main
```

Look at the Explorer: **`specials.txt` is gone!** It hasn't been deleted. That commit only exists on `fall-specials`, and when you switch branches git changes your files to match the branch you're on.

{{image specials-on-branch | On `fall-specials`}}
{{image specials-on-main | On `main`: `specials.txt` is gone}}


Switch to `fall-specials` again and it comes back. Switch to `main` once more to finish the level.
