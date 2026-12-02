import git from 'isomorphic-git'
import { lfs, pfs, ROOT, join } from './fs'
import { statusRows, isRepo, currentBranch, walk, mergeState, history, resolveRev } from './gitShell'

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
  /** tag name -> subject of the commit it points at */
  tagged: Record<string, string>
  /** tags that carry their own message (git tag -a) */
  annotatedTags: string[]
  /** HEAD points at a commit, not a branch */
  detached: boolean
  /** a merge stopped on conflicts and hasn't been committed or aborted */
  merging: boolean
  /** files still waiting for the conflict to be resolved and `git add`ed */
  conflicts: string[]
  stashes: number
  /** commit subjects reachable from HEAD, newest first */
  history: string[]
  /** branch -> commit subjects reachable from it, newest first */
  branchLogs: Record<string, string[]>
  /** path -> file contents on disk (excludes .git) */
  files: Record<string, string>
  /** goal index -> how many commands had been typed when that goal's onPass event ran (set by the app) */
  fired: Record<number, number>
  /** terminal commands typed during the current level (set by the app, not by takeSnapshot) */
  commands: string[]
  /** indexes into `commands` of git commands that failed (printed an error) */
  failed: number[]
  /** review levels: index into `commands` where the current goal's turn began (when the previous step was done) */
  since: number
  /** `git show <rev>` commands that worked: the command index and the subject of the commit it showed */
  shown: { at: number; subject: string }[]
}

/** Fill in the snapshot's command info: what was typed, what failed, and which commits `git show` displayed. */
export async function addCommands(snap: Snapshot, commands: string[], failed: number[]) {
  snap.commands = commands
  snap.failed = failed
  snap.shown = []
  if (!snap.isRepo) return
  for (let i = 0; i < commands.length; i++) {
    const m = /^git\s+show\s+(\S+)/.exec(commands[i].trim())
    if (!m || failed.includes(i)) continue
    const rev = m[1].replace(/:.*$/, '') // `git show HEAD:menu.txt` shows a file from that commit
    try {
      const oid = await resolveRev(rev)
      snap.shown.push({ at: i, subject: (await git.readCommit({ fs: lfs, dir: ROOT, oid })).commit.message.split('\n')[0] })
    } catch { /* no longer resolves */ }
  }
}

export async function takeSnapshot(): Promise<Snapshot> {
  const files: Record<string, string> = {}
  for (const f of await walk(ROOT)) {
    try { files[f] = (await pfs.readFile(join(ROOT, f), 'utf8')) as string } catch { /* skip */ }
  }
  const snap: Snapshot = {
    isRepo: false, branch: null, branches: [], head: null, commits: 0, merges: 0,
    staged: [], committed: [], unstaged: [], untracked: [], tags: [], tagged: {}, annotatedTags: [], detached: false,
    merging: false, conflicts: [], stashes: 0, history: [], branchLogs: {}, files, commands: [], fired: {}, failed: [], since: 0, shown: [],
  }
  if (!(await isRepo())) return snap
  snap.isRepo = true
  snap.branch = await currentBranch()
  const fs = lfs, dir = ROOT
  try { snap.head = await git.resolveRef({ fs, dir, ref: 'HEAD' }) } catch { /* no commits yet */ }
  try { snap.committed = await git.listFiles({ fs, dir, ref: 'HEAD' }) } catch { /* no commits yet */ }
  try { snap.tags = await git.listTags({ fs, dir }) } catch { /* ignore */ }
  snap.branches = await git.listBranches({ fs, dir })
  snap.detached = !snap.branch && !!snap.head
  const subject = (m: string) => m.split('\n')[0]

  const seen = new Map<string, number>()
  for (const b of snap.branches) {
    try {
      const log = await history([b])
      for (const c of log) seen.set(c.oid, c.commit.parent.length)
      snap.branchLogs[b] = log.map(c => subject(c.commit.message))
    } catch { /* empty branch */ }
  }
  if (snap.head) snap.history = (await history(['HEAD'])).map(c => subject(c.commit.message))
  for (const t of snap.tags) {
    try {
      let oid = await git.resolveRef({ fs, dir, ref: 'refs/tags/' + t })
      try { oid = (await git.readTag({ fs, dir, oid })).tag.object; snap.annotatedTags.push(t) } catch { /* lightweight */ }
      snap.tagged[t] = subject((await git.readCommit({ fs, dir, oid })).commit.message)
    } catch { /* ignore */ }
  }
  const ms = await mergeState()
  snap.merging = !!ms
  snap.conflicts = ms?.conflicts ?? []
  try { snap.stashes = ((await git.stash({ fs, dir, op: 'list' })) as unknown as string[]).length } catch { /* none */ }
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
