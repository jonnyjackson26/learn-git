# Level 5: Unstage a change

Staged a change by mistake? You can take it back out of the staging area without losing your edits.

A change to `hello.ts` is currently staged. Unstage it:

```
git restore --staged hello.ts
```

The file stays modified, but it's no longer queued for the next commit.
