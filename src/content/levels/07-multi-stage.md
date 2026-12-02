# Staging multiple files

So far you've staged one file at a time. You can also stage several files in a single command.

To stage `hours.txt` and `location.txt` together, list them both:

```
git add hours.txt location.txt
```

There's also a shortcut. Running:

```
git add .
```

stages *every* changed file in the current folder — not just these two. The period (`.`) means "everything here." It's convenient, but be careful with it on a real project: it's easy to accidentally stage a file you didn't mean to commit yet.

You can also stage every changed file at once in the **Source Control** panel: hover the **Changes** heading and click its **+** (Stage All) button.

{{demo stage-all-terminal | Stage everything with `git add .`}}
{{demo stage-all-button | Or hover Changes and click Stage All (+)}}


Stage and commit both files:

```
git add .
git commit -m "add hours and location"
```

Or click Stage All, type a message in the Source Control panel and click **Commit**.

Then confirm the commit actually went through by checking your history:

```
git log
```
