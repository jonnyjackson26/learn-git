# The three-step workflow

Your files move through three places in git. Once you understand these, most of git makes sense:

```
Working directory  --git add-->  Staging area  --git commit-->  Repository
```

1. **Working directory**: the files in your project folder, where you create and edit things. New files show up here as **U** (untracked), and edited files as **M** (modified).
2. **Staging area**: a waiting room for the changes you've chosen to include in your next commit. Running `git add` moves a file here.
3. **Repository**: the permanent history stored in the `.git` folder. Running `git commit` saves everything in the staging area as a new commit.

This is why there are two steps to save your work: you first choose *what* goes in (`git add`), then you save it (`git commit`).

There are three new files in your project now, and all of them start in the working directory. Move `index.html` through the whole workflow:

1. Stage it: `git add index.html`
2. Commit it: `git commit -m "add index.html"`

Watch what happens in Source Control as you go. The other two files stay untracked, because you didn't add them.
