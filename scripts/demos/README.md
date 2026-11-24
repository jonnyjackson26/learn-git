# Demo videos

Short looping clips shown in lesson instructions. Each `NAME.mjs` here drives the real app with
Playwright and records to `src/content/demos/NAME.mp4`. Re-run them whenever the UI changes.

```sh
npm run demos                  # record every demo
npm run demos init-terminal    # record just one (or several, space-separated)
```

Requirements: `ffmpeg` on your PATH, and once per machine `npx playwright install chromium`.
The script starts its own dev server, so nothing else needs to be running.

## Showing a demo in a lesson

Put a line like this in a level's markdown (`src/content/levels/*.md`):

```md
{{demo init-terminal | Type `git init` in the terminal}}
{{demo init-button | Or click Initialize Repository}}
```

Consecutive demo lines appear side by side, inside a collapsed "Help" section. Backticks in a caption become inline code.

## Writing a new demo

Copy an existing demo and change the steps. A demo is an async function that gets a
`Director` (see `lib.mjs`):

| Call | What it does |
| --- | --- |
| `d.openLevel(n)` | Open level `n` in a fresh workspace. Call first. |
| `d.resizePanel(y)` | Drag the terminal panel's top edge to `y` before recording. |
| `d.hold(secs)` | Record without changes (pauses). |
| `d.zoomTo({ x, y, w })` | Smoothly zoom the camera to a 16:9 region of the 1280×720 app. |
| `d.moveTo(locatorOrPoint, secs)` | Glide the cursor there. Hover styles apply. |
| `d.moveBy(dx, dy)` | Nudge the cursor, e.g. off text it would cover. |
| `d.click()` | Click with a press animation and a yellow ripple. |
| `d.type(text, cps)` / `d.press(key)` | Type at a readable pace / press a key. |
| `d.page` | The Playwright page, for waiting on results. |

Tips: start with about a second at full view so learners see *where* things are, then zoom in.
A zoom width around 450px is about 3x and very readable. End with 2–3s on the result. Every
frame is a screenshot, so wait for real results with `d.page...waitFor()` before the final hold.
To find coordinates, screenshot the app at 1280×720 and read them off.
