/** One step on the undo/redo timeline. */
export interface Entry {
  label: string
  undo: () => unknown
  redo: () => unknown
  /** Fold `next` into this entry instead of pushing it (e.g. back-to-back tab switches). */
  merge?: (next: Entry) => boolean
  /** After a merge: true if this entry now changes nothing and should be dropped. */
  isNoop?: () => boolean
}

/**
 * A single shared undo/redo timeline for UI and workspace changes.
 * Async work (workspace snapshots, undo, redo) runs one at a time through `run`, so an undo
 * can't interleave with a git command that is still being recorded.
 */
export class History {
  private undos: Entry[] = []
  private redos: Entry[] = []
  private queue: Promise<unknown> = Promise.resolve()
  private listeners = new Set<() => void>()

  subscribe(fn: () => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }
  private notify() { this.listeners.forEach(f => f()) }

  get nextUndo() { return this.undos[this.undos.length - 1] ?? null }
  get nextRedo() { return this.redos[this.redos.length - 1] ?? null }

  /** Run `fn` after any queued history work. Never call `run` from inside a queued task. */
  run<T>(fn: () => Promise<T> | T): Promise<T> {
    const p = this.queue.then(fn)
    this.queue = p.catch(() => {})
    return p
  }

  push(e: Entry) {
    const top = this.nextUndo
    if (top?.merge?.(e)) { if (top.isNoop?.()) this.undos.pop() }
    else this.undos.push(e)
    this.redos = []
    this.notify()
  }

  undo() {
    return this.run(async () => {
      const e = this.undos.pop(); if (!e) return
      this.notify()
      await e.undo()
      this.redos.push(e); this.notify()
    })
  }

  redo() {
    return this.run(async () => {
      const e = this.redos.pop(); if (!e) return
      this.notify()
      await e.redo()
      this.undos.push(e); this.notify()
    })
  }

  clear() { this.undos = []; this.redos = []; this.notify() }
}
