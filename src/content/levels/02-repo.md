# What is a repository?

You'll notice that you now have a [`.git` folder](term:git-folder) at the top of your [file explorer](term:explorer). Technically, all a git repository is is this [hidden](term:hidden) `.git` [directory](term:directory) inside your project folder. It stores all [metadata](term:metadata), configuration settings, and past versions. Feel free to look around inside the folder now, but it'll make more sense as we continue through this tutorial.

{{image explorer-before | Before `git init`}}
{{image explorer-after | After: a new `.git` folder}}

You'll also notice that the Source Control panel changed and now shows your file with a green **U**. This stands for [*untracked*](term:untracked), meaning git has not yet started keeping track of it. In the next level you'll learn how to start [tracking](term:tracked) files in git.
