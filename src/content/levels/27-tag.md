# Tag a release

The menu, hours and location are all in good shape. Time to call this **[version](term:release) 1.0**.

A **[tag](term:tag)** is a name that points at one commit, like `v1.0`. Unlike a branch, a tag never moves. It's a permanent bookmark for a moment in history, usually a release.

Tag the commit you're on with [`git tag`](term:git-tag):

```
git tag v1.0
```

List your tags:

```
git tag
```

And find it in your history:

```
git log --oneline
```

The newest commit now shows `tag: v1.0`, and the tag appears in the Graph too. Anywhere git wants a commit, you can use the tag name instead: `git show v1.0`, `git checkout v1.0` and so on.
