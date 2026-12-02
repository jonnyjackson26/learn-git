# Staging multiple files

So far you've staged one file at a time. You can also stage several files in a single command by listing them after `git add`, separated by spaces: `git add file1.txt file2.txt`.

There's also a shortcut: `git add .` stages *every* changed file, without naming each one. The period (`.`) means "this folder": the one your terminal is in, which here is the project's [root](term:root). So everything in the project gets staged. It's convenient, but be careful with it on a real project: it's easy to accidentally stage a file you didn't mean to commit yet.

Stage and commit both files:

```
git add .
git commit -m "add hours and location"
```

Or, in the **Source Control** panel, hover the **Changes** heading and click its **+** (Stage All) button, then type a message and click **Commit**.

{{demo stage-all-terminal | Stage everything with `git add .`}}
{{demo stage-all-button | Or hover Changes and click Stage All (+)}}

Then confirm the commit actually went through by checking your history:

```
git log
```
