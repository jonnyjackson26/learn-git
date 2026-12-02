# Keep it secret: .gitignore

`secret-ingredient.txt` keeps showing up as untracked every time you check Source Control. You could just remember never to `git add` it… but there's an easier way.

A [`.gitignore`](term:gitignore) file tells git which files to stop paying attention to entirely — they won't show up as untracked, and even `git add .` will skip right over them.

Create a file named `.gitignore` in the [root](term:root) of the project (right-click in the Explorer → New File). Inside it, write the [path](term:path) of each file you want git to ignore, one per line. For now, we only want to ignore the secret ingredient so add:

```
secret-ingredient.txt
```

Make sure to save it.

Then check Source Control: `secret-ingredient.txt` no longer shows up under **Changes**. Git is now deliberately ignoring it.

{{demo gitignore-create | Right-click the Explorer → New File, name it `.gitignore`, add the line and save}}


Finally, commit the `.gitignore` file itself, so this rule sticks around for good:

```
git add .gitignore
git commit -m "ignore the secret ingredient"
```

Or hover `.gitignore` in the **Source Control** panel, click **+**, type the message and click **Commit**.
