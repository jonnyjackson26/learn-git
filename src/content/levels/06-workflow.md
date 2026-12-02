# The three-step workflow

Your files move through three places in git.

{{WORKFLOW_IMAGE}}

1. **[Working directory](term:working-directory)**: the files in your project folder, where you create and edit things. New files show up here as **U** (untracked), and edited files as **M** ([modified](term:modified)).
2. **Staging area**: a waiting room for the changes you've chosen to include in your next commit. When you run `git add` on a file, it's moved here.
3. **Repository**: the permanent history stored in the `.git` folder. When you run `git commit`, everything in the staging area is saved here.

This is why there are two steps to save your work: you first choose *what* goes in (`git add`), then you save it (`git commit`).

<hr>
<br>

This repository is for a pizza restaurant called "The Brick Oven". Three new files have been created. As you can see, they have a **U** so they are untracked and only exist on our computer, aka our *working directory*.

Move `menu.txt` through the whole workflow:

1. Stage it: `git add menu.txt`
2. Commit it: `git commit -m "add menu"`

Watch what happens in Source Control as you go. The other two files stay untracked, because you didn't add them.
