# Undo an unwanted edit

Take a look at `menu.txt` — somebody bumped the keyboard and the Margherita now costs **$1400**. Nobody's paying that.

Source Control shows the file as **M** (modified), because a correct, committed version of it already exists.

Good news: since the typo was never staged or committed, git can just throw it away and bring the file back to how it looked in your last commit with [`git restore`](term:git-restore). No manual fixing required.

```
git restore menu.txt
```

You can also do this in the **Source Control** panel: hover `menu.txt` and click the **Discard Changes** arrow (↶). It does the same thing as `git restore`.

{{demo restore-terminal | Run `git restore menu.txt`}}
{{demo discard-button | Or hover the file and click Discard Changes}}


Check `menu.txt` again — the price is back to normal, and the **M** is gone.
