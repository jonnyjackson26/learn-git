import git from 'isomorphic-git'
import { lfs, pfs, ROOT, join } from './fs'
import { statusRows, isRepo, currentBranch, walk } from './gitShell'

/** A read-only picture of the workspace, used by level goals to decide if they're met. */
export interface Snapshot {
  isRepo: boolean
  branch: string | null
  branches: string[]
  head: string | null
  /** unique commits reachable from any local branch */
  commits: number
  /** commits with more than one parent */
  merges: number
  staged: string[]
  /** files present in the HEAD commit */
  committed: string[]
  unstaged: string[]
  untracked: string[]
  tags: string[]
  /** path -> file contents on disk (excludes .git) */
  files: Record<string, string>
  /** terminal commands typed during the current level (set by the app, not by takeSnapshot) */
  commands: string[]
}

export async function takeSnapshot(): Promise<Snapshot> {
  const files: Record<string, string> = {}
  for (const f of await walk(ROOT)) {
    try { files[f] = (await pfs.readFile(join(ROOT, f), 'utf8')) as string } catch { /* skip */ }
  }
  const snap: Snapshot = {
    isRepo: false, branch: null, branches: [], head: null, commits: 0, merges: 0,
    staged: [], committed: [], unstaged: [], untracked: [], tags: [], files, commands: [],
  }
  if (!(await isRepo())) return snap
  snap.isRepo = true
  snap.branch = await currentBranch()
  const fs = lfs, dir = ROOT
  try { snap.head = await git.resolveRef({ fs, dir, ref: 'HEAD' }) } catch { /* no commits yet */ }
  try { snap.committed = await git.listFiles({ fs, dir, ref: 'HEAD' }) } catch { /* no commits yet */ }
  try { snap.tags = await git.listTags({ fs, dir }) } catch { /* ignore */ }
  snap.branches = await git.listBranches({ fs, dir })

  const seen = new Map<string, number>()
  for (const b of snap.branches) {
    try {
      for (const c of await git.log({ fs, dir, ref: b, depth: 500 })) seen.set(c.oid, c.commit.parent.length)
    } catch { /* empty branch */ }
  }
  snap.commits = seen.size
  snap.merges = [...seen.values()].filter(n => n > 1).length

  for (const r of await statusRows()) {
    if (r.head === 0 && r.stage === 0) { snap.untracked.push(r.file); continue }
    if (r.stage !== r.head) snap.staged.push(r.file)
    if (r.workdir !== r.stage) snap.unstaged.push(r.file)
  }
  return snap
}

/** Files whose contents differ between two snapshots (added, removed or edited). */
export function changedFiles(now: Snapshot, start: Snapshot): string[] {
  const names = new Set([...Object.keys(now.files), ...Object.keys(start.files)])
  return [...names].filter(f => now.files[f] !== start.files[f])
}

/** Did the user run `git <sub> ...` during this level? */
export function ranGit(now: Snapshot, sub: string): boolean {
  return now.commands.some(c => new RegExp('^git\\s+' + sub + '(\\s|$)').test(c.trim()))
}
