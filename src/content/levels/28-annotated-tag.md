# Annotated tags

The tag you just made is a **[lightweight](term:lightweight-annotated)** tag: just a name. An **annotated** tag also stores who made it, when, and a message. That makes it better for real releases.

First, someone left a typo tag behind, `v1.0-tset`. Delete it:

```
git tag -d v1.0-tset
```

Next, mark opening day. You can tag *any* commit, not just the current one. Find the hash of `add menu` with `git log --oneline`, then:

```
git tag -a v0.1 <hash> -m "opening day menu"
```

`-a` makes it annotated, and `-m` gives the message. Read it back:

```
git show v0.1
```

You'll see the tag's own message and tagger, followed by the commit it points to.
