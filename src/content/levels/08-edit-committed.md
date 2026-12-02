# Editing a committed file

The restaurant is changing its Sunday hours. Open `hours.txt` in the [editor](term:editor) and change:

```
Sunday: 12 PM - 8 PM
```

to:

```
Sunday: 12 PM - 6 PM
```

[Save the file](term:save) (**Ctrl+S**). Until you save, the file's [tab](term:tab) shows a dot (●).

{{demo edit-save | Edit the line, then save with Ctrl+S}}


Look at Source Control: `hours.txt` now shows an **M**, for *modified* — not a **U**. Git already knows this file; you committed it back in the last level. A **U** means "I've never seen this file before." An **M** means "I've seen this file before, and it's changed since."

Stage and commit the update:

```
git add hours.txt
git commit -m "update sunday hours"
```

Run these in the terminal, or in the **Source Control** panel hover `hours.txt` and click **+**, then type a message and click **Commit**.

{{demo stage-commit-button | Hover the file, click +, type a message and click Commit}}
