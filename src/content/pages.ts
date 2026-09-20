import welcome from './welcome.md?raw'

/**
 * A page of instructional text shown in the editor area when no file is open.
 * Body is markdown. To add a level: drop a `.md` file next to this one,
 * import it with `?raw`, and add an entry to `levels`.
 */
export interface Page {
  id: string
  title: string
  body: string
}

export const welcomePage: Page = { id: 'welcome', title: 'Welcome', body: welcome }

export const levels: Page[] = []

export const pageById = (id: string): Page | undefined =>
  id === welcomePage.id ? welcomePage : levels.find(l => l.id === id)
