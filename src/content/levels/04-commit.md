# Make a commit

Now that you’ve staged `README.md`, you’ll see an **A** next to it, meaning “Added.” The file is now in the **staging area**, ready to be committed.

A **commit** is a saved point in your project’s history. Think of it like a time machine: each commit records what your project looked like at that moment. If you make a mistake later, you can go back to an earlier commit.

A commit saves everything in the staging area and includes a message describing what changed. Your first commit is often called `"first commit"`.

Try creating your first commit:

```bash
git commit -m "first commit"
```

`-m` stands for “message.”

You can also commit from the **Source Control** panel by entering a message and clicking **Commit**.

{{demo commit-terminal | Run `git commit -m "first commit"` in the terminal}}
{{demo commit-button | Or type a message and click Commit}}
