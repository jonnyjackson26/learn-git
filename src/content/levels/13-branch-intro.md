# What is a branch?

So far every commit has gone in a single line, one after another. Real projects rarely work that way. You might want to try out a new idea without touching the version customers are seeing, or several people might be working on different things at once.

A **branch** lets you do that. It's a separate line of work. You can make commits on it without changing any other branch.

Under the hood, a branch is just a **label that points at a commit**. Your repository already has one: `main`. Every time you commit, the `main` label moves forward to the new commit.

There's one more label to know: **[HEAD](term:head)**. HEAD means "where you are right now". Usually it points at a branch, and that branch is the one your next commit will go on.

List your branches with [`git branch`](term:git-branch):

```
git branch
```

The `*` marks the branch you're on. Now look at your history:

```
git log --oneline
```

Next to the newest commit you'll see `(HEAD -> main)`. That means HEAD is on `main`, and `main` points at this commit. You can see the same `main` label in the **Graph** at the bottom of Source Control.
