# Unit reviews: plan

A review level comes after each unit. It gives the student a scenario and tasks written as outcomes, never as commands, and it re-tests skills that were taught once and never repeated (for example, `git init` happens only in level 1).

## Decisions

| Topic | Decision |
|-------|----------|
| Where | One review after each of Units 1–5. The Unit 5 review **replaces the capstone**, and Unit 6 is removed. |
| Starting state | Units 1–2: an empty folder with the theme's files and no repo, so the student must create one. Units 3–5: a repo prebuilt for that unit's skills. |
| Required? | No button to skip; like any level, the student can jump ahead from the level menu. |
| Hints | Tiered, on the current step. First click: what's missing, in plain words, based on the current state (no repo yet → "There's no repository in this folder yet…"). Second click: a link to the lesson that taught it, opened inside the review so the workspace is kept. Never shows the command. |
| Themes | One fixed theme per review, no picker. Made-up names only. U1 **Ridgeline Outdoor Expo**, U2 **Rosa's Taco Truck**, U3 **sports team**, U4 **band**, U5 the **expo** again, bigger (final project). |
| Wording | Each step is one action named with the Git term the lessons taught ("Create a Git repository in this folder", "Stage vendors.txt", "Commit vendors.txt", "View the commit history"). Never the command, and never a vague state like "the folder is tracked by Git". |
| Layout | Two or three sentences of story, then numbered steps. Done steps turn green, the current step is highlighted with its Hint button, later steps are dimmed. |
| Checking | File and branch names are exact (the steps name them). Commit messages and file contents can be anything. |

## Review contents

All five are built, in `src/content/reviews.ts`. File and branch names below are exact.

**Unit 1: Ridgeline Outdoor Expo** (empty folder)
1. Create a Git repository in this folder
2. Stage vendors.txt
3. Commit vendors.txt
4. View the commit history and find your commit

**Unit 2: Rosa's Taco Truck** (empty folder, re-tests Unit 1)
1. Create a Git repository in this folder
2. Add secret-salsa.txt to a .gitignore file and save it
3. Commit .gitignore, README.md, menu.txt and hours.txt (but not secret-salsa.txt)
4. In menu.txt, change the Chicken Burrito price from $10 to $11 and save
5. Commit the new price. *Event: Rosa's nephew types over hours.txt.*
6. View exactly which lines he changed (diff)
7. Throw away his changes so hours.txt matches your last commit (restore)

**Unit 3: Cedar Valley Hawks** (prebuilt: main, practice-times, captain)
1. Create a branch named tournament and switch to it
2. On tournament, create a file named tournament.txt and commit it
3. Switch back to main and merge tournament into it (fast-forward)
4. Merge practice-times into main (merge commit)
5. Merge captain into main (it will stop with a conflict)
6. Fix roster.txt: keep one captain, delete the conflict marker lines, and save
7. Stage roster.txt and commit the merge
8. Delete the tournament, practice-times and captain branches

**Unit 4: The Gravel Road Ramblers** (prebuilt; setlist.txt has unfinished changes, poster.txt is untracked)
1. Stash your unfinished changes to setlist.txt
2. Put poster.txt into the last commit ("add festval date") without making a new commit
3. Fix the last commit's message to "add festival date"
4. Show the commit that raised the t-shirt price
5. Undo the t-shirt price commit, but keep it in the history (revert). *Event: the drummer makes two "soundcheck" commits.*
6. Delete the drummer's two "soundcheck" commits and soundcheck.txt completely (reset --hard)
7. Bring your setlist.txt changes back from the stash

**Unit 5, final project: Ridgeline Outdoor Expo, year two** (prebuilt: main, food-trucks, booth-swap). Replaced the old capstone.
1. Copy only the "stay open later on Saturday" commit from food-trucks onto main (cherry-pick)
2. Create a branch named parking and switch to it
3. On parking, create a file named parking.txt and commit it
4. Switch back to main and merge parking into it
5. Merge booth-swap into main, fix the conflict in vendors.txt so booth 3 has one vendor, and commit the merge
6. Delete the parking and booth-swap branches (keep food-trucks: it isn't finished)
7. Tag the finished main as v1.0 with an annotated tag

## How it works

- `review: true` on a level shows its goals as numbered steps with a Hint button. The bottom box is the same as a normal level's.
- `hint` on a goal: a `{ text, lesson }`, or a function of the workspace that returns one. The lesson link opens in place, so the review's workspace is kept.
- `onPass` on a goal runs once, the first time it passes, and can change the workspace and return a message (shown as a toast and in the terminal). `Snapshot.fired[i]` is the command count when goal i's event ran, so a later step can require a command typed after it.
- Steps count in order: a step only passes once every step before it has, and a command only counts if it worked and was typed during that step's turn (`Snapshot.since`, `Snapshot.failed`). `Snapshot.shown` lists the commits `git show` displayed.
- Undo and redo also restore which steps passed and which events have happened, so undoing past an event makes it run again.
- Progress is saved by level id (`lg.levelId`). Nothing is deployed yet, so there is no migration for old saved progress.
- Mistakes that need a later unit's tools to undo (e.g. committing the secret file in Unit 2) get a hint to restart the review from the level menu.
