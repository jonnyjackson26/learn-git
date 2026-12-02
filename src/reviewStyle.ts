/**
 * How a unit review shows its tasks. Prototype switch: each worktree sets a different value.
 *  - 'story-checklist': the scenario, then the goal checklist (like the capstone)
 *  - 'story-hidden':    the scenario; goals appear only once met, plus a count of what's left
 *  - 'checklist':       no scenario, just the goal checklist
 */
export type TaskStyle = 'story-checklist' | 'story-hidden' | 'checklist'
export const TASK_STYLE: TaskStyle = 'story-checklist'
