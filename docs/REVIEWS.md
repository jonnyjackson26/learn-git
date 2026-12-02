# Unit reviews: plan

A review level comes after each unit. It gives the student a scenario and tasks written as outcomes, never as commands, and it re-tests skills that were taught once and never repeated (for example, `git init` happens only in level 1).

## Decisions

| Topic | Decision |
|-------|----------|
| Where | One review after each of Units 1–5. The Unit 5 review **replaces the capstone**, and Unit 6 is removed. |
| Starting state | Units 1–2: an empty folder with the theme's files and no repo, so the student must create one. Units 3–5: a repo prebuilt for that unit's skills. |
| Required? | No. Reviews can be skipped with a "Skip review" button. |
| Hints | Tiered. First click: what's missing, in plain words, based on the current state (no repo → "You need to create a repository first"). Second click: a link to the lesson that taught it. Never shows the command. |
| Themes | The student picks a theme at each review. Same Git tasks, different files and story. First release: **Restaurant** and **Outdoor expo**. Later: **Sports team** and **Band**. Use made-up business names only, no real brands. |
| Checking | File and branch names are exact (the story names them). Commit messages and file contents can be anything. |
| Task display | Undecided. Prototype three styles in separate worktrees on the Unit 1 review with one theme, then pick: (A) story + goal checklist, (B) story only with upcoming goals hidden, (C) checklist only. |

## Review contents (draft, approved)

**Unit 1** (empty folder)
1. Start tracking the folder with Git
2. Commit the first version of the main file
3. Look at the history to confirm it's there

**Unit 2** (empty folder, re-tests Unit 1)
1. Start tracking the folder
2. Keep a private file out of Git for good (`.gitignore`, never committed)
3. Commit the other files
4. Make a requested change to a file and commit it
5. A scripted "accident" garbles a file. Undo it without committing (needs the new goal-triggered event)

**Unit 3** (prebuilt)
1. Branch, add a file, commit, merge back (fast-forward)
2. Merge a teammate's branch that has split off from main (merge commit)
3. Merge a second teammate branch that conflicts. Resolve it and finish the merge
4. Delete the merged branches

**Unit 4** (prebuilt)
1. Find which commit changed something (show / log)
2. Fix the last commit's message and add a missing file to it (amend)
3. Undo an old bad commit safely (revert)
4. Set aside work in progress, commit an urgent fix, then bring the work back (stash)
5. Throw away two junk test commits (reset)

**Unit 5 = final project** (prebuilt)
1. Copy one fix from an unfinished branch onto main (cherry-pick)
2. Branch, commit, and merge a feature, including a conflict
3. Tag the release `v1.0` with an annotated tag

## Engineering work

1. **Progress by level id.** Progress is saved by level number now, so inserting reviews between units would shift every later level. Switch to ids, and migrate saved numbers to ids once.
2. **Review level type.** A `review: true` flag on `LevelDef`, a `themes` map (theme → body + setup + per-goal hints), a theme picker, and a Skip button.
3. **Hint button.** Find the first unmet goal, show its plain-words hint (hints can depend on state, e.g. `!n.isRepo`), then on a second click a link to the lesson that taught it.
4. **Goal-triggered events.** Allow `onPass(t)` on a goal to change the workspace (for the Unit 2 accident).
5. Remove the capstone (level 29 / Unit 6) once the Unit 5 review exists.
