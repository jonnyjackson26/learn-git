/**
 * Stops for the IDE tour (started from the Welcome level, the Help dialog, or View > Take IDE Tour).
 * `target` is one or more CSS selectors; the highlight covers all matching elements together.
 * A stop whose target isn't on screen when the tour starts is skipped. A single "Show me" stop whose target
 * is missing still shows its card, in the middle of the screen.
 */
import { MOD } from '../platform'

export interface TourStep {
  target: string[]
  title: string
  /** plain text; `backticks` render as code */
  body: string
}

export const tourSteps: TourStep[] = [
  {
    target: ['.pane-files'],
    title: 'Explorer',
    body: 'These are the files in your project. Click a file to open it in the editor. Right-click for New File, Rename and Delete.',
  },
  {
    target: ['.pane-scm'],
    title: 'Source Control',
    body: 'Shows what git sees: which files changed, which are staged, and a box to write a commit. Most lessons use the terminal, but this view shows you the result.',
  },
  {
    target: ['.pane-graph'],
    title: 'Graph',
    body: 'A picture of your commit history. Each dot is a commit, and the lines show where branches split and merge.',
  },
  {
    target: ['.tabs', '.crumbs', '.editor-area'],
    title: 'Editor & tabs',
    body: `Files you open show up here as tabs. The Instructions tab is always first and holds the current lesson and its goals. Save edits with ${MOD}+S.`,
  },
  {
    target: ['.defs-tab'],
    title: 'Definitions',
    body: 'Every git and IDE word used in the lessons, explained. In a lesson, click an underlined word with a book icon to jump straight to its definition here.',
  },
  {
    target: ['.panel'],
    title: 'Terminal',
    body: 'This is where you type git commands. Press Enter to run one. Type `help` if you’re stuck, `tour` to see this tour again, and `continue` to go to the next level.',
  },
  {
    target: ['.level-btn'],
    title: 'Level picker',
    body: 'Shows your current unit and level. Click it to jump to any level, even ones you haven’t reached yet.',
  },
  {
    target: ['.menubar-right button.tb-btn'],
    title: 'Reset & Help',
    body: 'Help explains how this site works. Reset erases all your files and progress, so use it carefully.',
  },
  {
    target: ['.statusbar'],
    title: 'Status bar',
    body: 'The left side shows your current branch. On the right, click the theme name to change colors.',
  },
]
