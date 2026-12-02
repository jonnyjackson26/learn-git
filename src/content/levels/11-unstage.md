# Oops, don't stage that

The chef just handed you `secret-ingredient.txt` — the restaurant's secret recipe. Out of habit you ran `git add .`, and now it's sitting in the staging area, one commit away from being written into history forever.

Nobody outside the kitchen should ever see this file. Let's get it back out of staging:

```
git restore --staged secret-ingredient.txt
```

Or, in the **Source Control** panel, hover `secret-ingredient.txt` under **Staged Changes** and click **−** (Unstage).

{{demo unstage-terminal | Run `git restore --staged secret-ingredient.txt`}}
{{demo unstage-button | Or hover the staged file and click Unstage (−)}}


Check Source Control — the file drops back down to **U** (untracked). It still exists on your computer; git has just forgotten it was ever staged.
