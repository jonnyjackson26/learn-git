# Demo videos and screenshots

Short looping clips and still images shown in lesson instructions. Each script here drives the
real app with Playwright and saves to `src/content/demos/` (videos as `SCRIPTNAME.mp4`, stills
as `NAME.png`). Re-run them whenever the UI changes.

```sh
npm run demos                  # record every demo
npm run demos init-terminal    # record just one (or several, space-separated)
```

Requirements: `ffmpeg` on your PATH, and once per machine `npx playwright install chromium`.
The script starts its own dev server, so nothing else needs to be running.

## Showing them in a lesson

Put lines like these in a level's markdown (`src/content/levels/*.md`):

```md
{{demo init-terminal | Type `git init` in the terminal}}
{{demo init-button | Or click Initialize Repository}}

{{image explorer-before | Before `git init`}}
{{image explorer-after | After: a new `.git` folder}}
```

Consecutive lines of the same kind appear side by side. `demo` videos go inside a collapsed
"Help" section, and `image` stills show inline. Backticks in a caption become inline code.

## Writing a new demo

Copy an existing demo and change the steps. A demo is an async function that gets a
`Director` (see `lib.mjs`):

| Call | What it does |
| --- | --- |
| `d.openLevel(n)` | Open level `n` in a fresh workspace. Call first. |
| `d.startInTerminal()` | Standard terminal opening: taller panel, full view, zoom in, click to focus. |
| `d.typeCommand(line)` | Type a command at a readable pace and press Enter. |
| `d.hold(secs)` | Record without changes (pauses). |
| `d.zoomTo({ x, y, w })` | Smoothly zoom/pan the camera to a 16:9 region of the 1280×720 app. |
| `d.moveTo(locatorOrPoint, secs)` | Glide the cursor there. Hover styles apply. |
| `d.moveBy(dx, dy)` | Nudge the cursor, e.g. off text it would cover. |
| `d.click()` / `d.click({ double: true })` | Click (or double-click) with a press animation and a yellow ripple. |
| `d.rightClick()` | Right-click, e.g. to open a context menu. |
| `d.drag(from, to)` | Press, glide and release, e.g. to select lines of text. |
| `d.type(text, cps)` / `d.press(key)` | Type at a readable pace / press a key. |
| `d.key('Control+S', 'Ctrl + S')` | Press a shortcut and show it on screen as a keycap. |
| `d.textPoint(locator, text)` | Screen point of some text inside an element (e.g. a word in an editor line). |
| `d.runCommand(line)` | Run a terminal command instantly, unrecorded (setup). |
| `d.resizePanel(y)` | Drag the terminal panel's top edge to `y` before recording. |
| `d.still(name, rect, { highlight })` | Save a screenshot as `NAME.png`. `rect` can be an array to stack areas (e.g. Explorer + status bar); `highlight` outlines locators in yellow. |
| `d.page` | The Playwright page, for waiting on results. |

Ready-made cameras in `lib.mjs`: `TERMINAL_CAMERA`, `EXPLORER_CAMERA`, `EDITOR_CAMERA`,
`SCM_CAMERA` and `GRAPH_CAMERA`. Confirm popups (like "Discard changes?") are accepted
automatically, because native popups can't be filmed.

A script that only calls `d.still` produces images and no video (see `explorer-before-after.mjs`).

Tips: start with about a second at full view so learners see *where* things are, then zoom in.
A zoom width around 450px is about 3x and very readable. End with 2–3s on the result. Every
frame is a screenshot, so wait for real results with `d.page...waitFor()` before the final hold.
To find coordinates, screenshot the app at 1280×720 and read them off.
