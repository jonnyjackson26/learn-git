# Learn Git

[![Try it live](https://img.shields.io/badge/try_it-live-007acc)](https://learn-git.jrsjackson26.workers.dev/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/jonnyjackson26/learn-git?style=flat)](https://github.com/jonnyjackson26/learn-git/stargazers)

An interactive git tutorial that runs entirely in your browser. You learn by typing real git commands into a real terminal, editing files in a VS Code-style editor, and watching your commit graph change as you go. There is nothing to install, no account to create, and nothing you can break.

**[Try it at learn-git.jrsjackson26.workers.dev](https://learn-git.jrsjackson26.workers.dev/)**

[![Learn Git: the in-browser editor showing a branching lesson, the commit graph and a terminal](public/og-image.png)](https://learn-git.jrsjackson26.workers.dev/)

## Features

- **A real git repository.** Commands run against an actual repository in your browser, not a simulation of one.
- **A familiar editor.** Explorer, Source Control panel, tabs and a terminal, laid out like VS Code, so the skills carry over.
- **A live commit graph** that shows branches, merges and tags as you create them.
- **Short, focused levels** with goals that are checked automatically after every command and every save.
- **Two ways to do everything.** Each step can be done in the terminal or with the Source Control buttons.
- **Built-in definitions.** Underlined terms in each lesson open a short explanation.
- **Unit reviews** that put each unit's skills to use in a new scenario, with hints instead of step-by-step commands.
- **Private by design.** Your files and progress stay in your browser. There is no server.

## See it in action

![Staging and committing in Learn Git](docs/media/hero.gif)

## What you'll learn

34 levels in 5 units. The lessons follow a small pizza restaurant's repository, and each unit picks up where the last one ended.

| Unit | Topics |
|------|--------|
| 1. Getting started | `init`, what a repository is, `add`, `commit`, `log` |
| 2. The everyday workflow | the three-step workflow, staging several files, modified vs. untracked, `restore`, `diff`, unstaging, `.gitignore` |
| 3. Branching & merging | branches and `HEAD`, `switch`, fast-forward merges, merge commits, deleting branches, merge conflicts |
| 4. Undoing & time travel | `show`, detached `HEAD`, `commit --amend`, `revert`, `reset`, `stash` |
| 5. Cherry-pick & tags | `cherry-pick`, lightweight and annotated tags |

Remotes (`clone`, `push`, `pull`) are not covered yet. See [docs/CURRICULUM.md](docs/CURRICULUM.md) for the full outline.

## How it works

Learn Git is a static single-page app. Everything happens on the client:

- **[isomorphic-git](https://isomorphic-git.org/)** is a pure JavaScript implementation of git. It runs every command, and the shell in [src/gitShell.ts](src/gitShell.ts) adds what it doesn't provide, such as merge-conflict state, `revert` and a merge-aware `log`.
- **[LightningFS](https://github.com/isomorphic-git/lightning-fs)** gives isomorphic-git a file system stored in IndexedDB, which is why your work survives a page reload.
- **[Monaco](https://microsoft.github.io/monaco-editor/)** (the editor behind VS Code) and **[xterm.js](https://xtermjs.org/)** provide the editor and the terminal.
- **React** and **Vite** for the interface and the build. The site is hosted on Cloudflare.

Each level has a setup script that builds its starting repository and a list of goals, each a small test comparing the workspace before and after.

## Run locally

Requires Node.js 20 or later.

```bash
git clone https://github.com/jonnyjackson26/learn-git.git
cd learn-git
npm install
npm run dev
```

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build the site into `dist/` |
| `npm run demos [name]` | Record the demo clips shown in lessons (needs ffmpeg and `npx playwright install chromium`) |
| `npm run og` | Render the link-preview image to `public/og-image.png` |

## Contributing

Bug reports and suggestions are welcome in [Issues](https://github.com/jonnyjackson26/learn-git/issues).

To add or change a level, start with the notes at the top of [src/content/levels.ts](src/content/levels.ts). Each level's text lives in [src/content/levels/](src/content/levels/) as a Markdown file, and unit reviews are in [src/content/reviews.ts](src/content/reviews.ts).

## License

[MIT](LICENSE). Git and the Git logo are trademarks of Software Freedom Conservancy, Inc. This project is not affiliated with or endorsed by the Git project. The Git logo is by Jason Long, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
