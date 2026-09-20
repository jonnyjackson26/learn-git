# Your commit history

Your first commit is saved. Look at the **Graph** section at the bottom of the Source Control panel: your commit now appears as a row, with the message `first commit` and a small `main` label showing which branch it's on. Every new commit you make will add another row.

The **A** next to `README.md` is gone too. Its changes are safely stored in the repository, so there's nothing left to commit.

You can see the same history in the terminal with `git log`. It lists every commit, newest first, with:

- a long ID called a *hash* that uniquely identifies the commit
- the author and the date
- the commit message

Try it:

```bash
git log
```

For a compact view with one line per commit, try `git log --oneline`.
