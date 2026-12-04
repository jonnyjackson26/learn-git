import git from 'isomorphic-git'
import { lfs, pfs, ROOT, join } from './fs'

const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPod|iPhone|iPad/i.test(navigator.platform ?? '')
const copyHint = isMac ? 'Cmd+C' : 'Ctrl+Shift+C'
const pasteHint = isMac ? 'Cmd+V' : 'Ctrl+V'

const fs = lfs
const dir = ROOT

export interface ShellIO {
  write: (s: string) => void
  onFsChange: () => void
  /** called when the command fails (prints an error), so callers can tell success from failure */
  onFail?: () => void
}

const c = {
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  /** something to type: bold cyan, so it stands out without quotes */
  cmd: (s: string) => `\x1b[1;36m${s}\x1b[0m`,
}
export const cmdStyle = c.cmd

/** Every `git <command>` this terminal runs. runGit refuses anything else, so this list is the source of truth. */
export const GIT_COMMANDS = [
  'init', 'status', 'add', 'rm', 'commit', 'restore', 'log', 'diff', 'show', 'rev-parse', 'ls-files',
  'branch', 'switch', 'checkout', 'merge', 'revert', 'reset', 'stash', 'cherry-pick', 'tag', 'config',
  'version', 'help',
]

export function tokenize(line: string): string[] {
  const out: string[] = []
  let cur = '', q: string | null = null, has = false
  for (const ch of line) {
    if (q) { if (ch === q) q = null; else cur += ch }
    else if (ch === '"' || ch === "'") { q = ch; has = true }
    else if (/\s/.test(ch)) { if (cur || has) out.push(cur); cur = ''; has = false }
    else cur += ch
  }
  if (cur || has) out.push(cur)
  return out
}

/** `help`: the short beginner menu */
export const HELP = `This is the terminal. Type a command and press Enter to run it.

  ${c.cmd('tour')}       show me around the screen
  ${c.cmd('continue')}   go to the next level (once this level's goals are done)
  ${c.cmd('clear')}      wipe this box clean
  ${c.cmd('git help')}   list every git command

Tips
  Copy: select text (or ${copyHint})    Paste: ${pasteHint} or right-click
  Ctrl+C cancels what you're typing
  Scroll up to see earlier output

Stuck? Read the Instructions on the left, or type ${c.cmd('tour')}.`

/** `git help`: the full reference */
export const GIT_HELP = `Every git command this terminal understands (they all run locally, in your browser).

  Basics     git init | status | add <paths|.> | rm [--cached] <paths>
             git commit -m <msg> [-a] [--amend] | restore [--staged] <paths>
  History    git log [--oneline] [--all] [-n N] [ref] | diff [--staged]
             git show [ref] | rev-parse [--short] <ref> | ls-files
  Branches   git branch [-d|-D|-m] [name] | switch [-c] <branch>
             git checkout [-b] <branch|commit> | merge <branch> | merge --abort
  Undo       git revert <commit> | reset [--soft|--mixed|--hard] [commit]
             git stash [push|list|pop|apply|drop] | cherry-pick <commit>
  Tags       git tag [-a] [-m <msg>] [-d] [name] [commit]
  Other      git config <key> [value] | version

  Commits can be named by hash (abc1234), branch, tag, HEAD, HEAD~1, HEAD~2 ...

  clear  -  clear the screen      help  -  the short beginner menu
  tour  -  show me around the screen
  continue (or c)  -  go to the next level once its goals are met

  Copy: select text (or ${copyHint})    Paste: ${pasteHint} or right-click
  Ctrl+C cancels the current line`

export async function author() {
  const name = (await git.getConfig({ fs, dir, path: 'user.name' })) || 'Learn Git User'
  const email = (await git.getConfig({ fs, dir, path: 'user.email' })) || 'user@learngit.local'
  return { name, email }
}

export async function walk(p: string, base = ''): Promise<string[]> {
  const out: string[] = []
  for (const n of await pfs.readdir(p)) {
    if (n === '.git') continue
    const full = join(p, n)
    const rel = base ? base + '/' + n : n
    if ((await pfs.stat(full)).isDirectory()) out.push(...(await walk(full, rel)))
    else out.push(rel)
  }
  return out
}

function expand(paths: string[], all: string[]) {
  const res = new Set<string>()
  for (const p0 of paths) {
    const p = p0.replace(/^\.\//, '')
    if (p === '.' || p === '') all.forEach(f => res.add(f))
    else for (const f of all) if (f === p || f.startsWith(p.replace(/\/$/, '') + '/')) res.add(f)
    if (![...res].some(f => f === p || f.startsWith(p + '/')) && p !== '.') res.add(p)
  }
  return [...res]
}

export type StatusRow = { file: string; head: number; workdir: number; stage: number }
export async function statusRows(): Promise<StatusRow[]> {
  const m = await git.statusMatrix({ fs, dir })
  return m.filter(r => !(r[1] === 1 && r[2] === 1 && r[3] === 1)).map(([file, head, workdir, stage]) => ({ file: file as string, head, workdir, stage }))
}

export const stagePaths = async (files: string[]) => {
  for (const f of files) {
    try { await pfs.stat(join(ROOT, f)); await git.add({ fs, dir, filepath: f }) } catch { await git.remove({ fs, dir, filepath: f }) }
  }
  await markResolved(files)
}
export const unstagePaths = async (files: string[]) => { for (const f of files) await git.resetIndex({ fs, dir, filepath: f }) }
export async function discardPaths(files: string[]) {
  for (const f of files) {
    let inHead = true
    try { await git.readBlob({ fs, dir, oid: await git.resolveRef({ fs, dir, ref: 'HEAD' }), filepath: f }) } catch { inHead = false }
    if (inHead) await git.checkout({ fs, dir, filepaths: [f], force: true })
    else { try { await pfs.unlink(join(ROOT, f)) } catch { /* gone */ } }
  }
}

/** Commit the staging area. Finishes an in-progress merge (two parents) when there is one. */
export async function commitAll(message?: string, opts: { amend?: boolean } = {}) {
  const ms = await mergeState()
  if (ms) {
    if (ms.conflicts.length) {
      throw new Error('error: Committing is not possible because you have unmerged files:\n'
        + ms.conflicts.map(f => '  ' + f).join('\n') + '\nFix the conflicts, then mark them resolved with git add <file>.')
    }
    const head = await git.resolveRef({ fs, dir, ref: 'HEAD' })
    const oid = await git.commit({ fs, dir, message: message || ms.message, author: await author(), parent: [head, ms.theirs] })
    await clearMergeState()
    return oid
  }
  if (opts.amend) return git.commit({ fs, dir, message, author: await author(), amend: true })
  if (!message) throw new Error('error: a commit message is required (use: git commit -m "msg")')
  const hasHead = await git.resolveRef({ fs, dir, ref: 'HEAD' }).then(() => true, () => false)
  if (hasHead && !(await statusRows()).some(r => r.stage !== r.head)) {
    throw new Error('nothing to commit (stage changes with git add first)')
  }
  return git.commit({ fs, dir, message, author: await author() })
}
export const currentBranch = async () => {
  try { return (await git.currentBranch({ fs, dir, fullname: false })) || null } catch { return null }
}
export const isRepo = async () => {
  try { await pfs.stat(join(ROOT, '.git')); return true } catch { return false }
}

// ---- merge state, kept in .git like real git (MERGE_HEAD, MERGE_MSG) plus our own conflict list ----
const gitFile = (n: string) => join(ROOT, '.git/' + n)
const readGitFile = async (n: string) => { try { return ((await pfs.readFile(gitFile(n), 'utf8')) as string) } catch { return null } }
const writeGitFile = (n: string, s: string) => pfs.writeFile(gitFile(n), s, 'utf8')
const rmGitFile = async (n: string) => { try { await pfs.unlink(gitFile(n)) } catch { /* not there */ } }
const lines = (s: string | null) => (s ?? '').split('\n').filter(Boolean)

export interface MergeState { theirs: string; message: string; conflicts: string[] }
export async function mergeState(): Promise<MergeState | null> {
  const theirs = (await readGitFile('MERGE_HEAD'))?.trim()
  if (!theirs) return null
  return { theirs, message: (await readGitFile('MERGE_MSG'))?.trim() || 'Merge', conflicts: lines(await readGitFile('LG_CONFLICTS')) }
}
async function clearMergeState() { for (const n of ['MERGE_HEAD', 'MERGE_MSG', 'LG_CONFLICTS', 'LG_MERGE_NEW']) await rmGitFile(n) }
async function markResolved(files: string[]) {
  const ms = await mergeState()
  if (!ms || !ms.conflicts.length) return
  await writeGitFile('LG_CONFLICTS', ms.conflicts.filter(f => !files.includes(f)).join('\n'))
}

/** isomorphic-git reads the committer from config for some commands (stash), so make sure one is set. */
async function ensureIdentity() {
  const a = await author()
  if (!(await git.getConfig({ fs, dir, path: 'user.name' }))) await git.setConfig({ fs, dir, path: 'user.name', value: a.name })
  if (!(await git.getConfig({ fs, dir, path: 'user.email' }))) await git.setConfig({ fs, dir, path: 'user.email', value: a.email })
}

/** Follow annotated tags to the commit they point at. */
async function peel(oid: string): Promise<string> {
  try { const { tag } = await git.readTag({ fs, dir, oid }); return peel(tag.object) } catch { return oid }
}

/** Resolve a revision like `main`, `v1.0`, `abc1234`, `HEAD~2` or `HEAD^` to a commit oid. */
export async function resolveRev(rev: string): Promise<string> {
  const m = /^(.*?)((?:[~^]\d*)*)$/.exec(rev)!
  const base = !m[1] || m[1] === '@' ? 'HEAD' : m[1]
  const bad = () => new Error(`fatal: ambiguous argument '${rev}': unknown revision`)
  let oid: string
  try { oid = await git.resolveRef({ fs, dir, ref: base }) } catch {
    if (!/^[0-9a-f]{4,40}$/i.test(base)) throw bad()
    try { oid = await git.expandOid({ fs, dir, oid: base.toLowerCase() }) } catch { throw bad() }
  }
  oid = await peel(oid)
  for (const step of m[2].match(/[~^]\d*/g) ?? []) {
    const n = step.length > 1 ? parseInt(step.slice(1)) : 1
    if (step[0] === '~') {
      for (let i = 0; i < n; i++) { const p = (await git.readCommit({ fs, dir, oid })).commit.parent[0]; if (!p) throw bad(); oid = p }
    } else if (n > 0) {
      const p = (await git.readCommit({ fs, dir, oid })).commit.parent[n - 1]; if (!p) throw bad(); oid = p
    }
  }
  return oid
}

const subjectOf = async (oid: string) => (await git.readCommit({ fs, dir, oid })).commit.message.split('\n')[0]

/** Files whose content differs between two commits (`from` null = everything in `to`). */
async function filesBetween(from: string | null, to: string): Promise<string[]> {
  const trees = from ? [git.TREE({ ref: from }), git.TREE({ ref: to })] : [git.TREE({ ref: to })]
  const out = await git.walk({
    fs, dir, trees,
    map: async (fp, entries) => {
      if (fp === '.') return
      const [a, b] = from ? entries : [null, entries[0]]
      if ((a && (await a.type()) === 'tree') || (b && (await b.type()) === 'tree')) return
      const oa = a ? await a.oid() : null, ob = b ? await b.oid() : null
      return oa !== ob ? fp : undefined
    },
  })
  return (out as (string | undefined)[]).filter((f): f is string => !!f)
}
const filesChangedIn = async (oid: string) => filesBetween((await git.readCommit({ fs, dir, oid })).commit.parent[0] ?? null, oid)

/** Tracked changes (staged or not) that a merge, revert or cherry-pick could overwrite. */
const hasTrackedChanges = async () => (await statusRows()).some(r => !(r.head === 0 && r.stage === 0))

type LogEntry = Awaited<ReturnType<typeof git.log>>[number]
/**
 * Commits reachable from `refs`, each listed once, newest first, and never a parent before its
 * child (isomorphic-git's own log repeats commits that are reachable through both sides of a merge).
 */
export async function history(refs: string[], depth?: number): Promise<LogEntry[]> {
  const all = new Map<string, LogEntry>()
  for (const ref of refs) for (const c of await git.log({ fs, dir, ref })) if (!all.has(c.oid)) all.set(c.oid, c)
  const seenAt = new Map([...all.keys()].map((k, i) => [k, i]))
  const children = new Map<string, number>()
  for (const c of all.values()) for (const p of c.commit.parent) children.set(p, (children.get(p) ?? 0) + 1)
  const ready = [...all.values()].filter(c => !children.get(c.oid))
  const out: LogEntry[] = []
  while (ready.length && (depth === undefined || out.length < depth)) {
    ready.sort((a, b) => b.commit.committer.timestamp - a.commit.committer.timestamp || seenAt.get(a.oid)! - seenAt.get(b.oid)!)
    const c = ready.shift()!
    out.push(c)
    for (const p of c.commit.parent) {
      const n = children.get(p)! - 1
      children.set(p, n)
      if (n === 0 && all.has(p)) ready.push(all.get(p)!)
    }
  }
  return out
}

/** oid -> labels like `HEAD -> main`, `tag: v1.0`, `fall-specials` (what `git log` prints in brackets) */
export async function decorations(): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>()
  const add = (oid: string, l: string) => map.set(oid, [...(map.get(oid) ?? []), l])
  const cur = await currentBranch()
  let head: string | null = null
  try { head = await git.resolveRef({ fs, dir, ref: 'HEAD' }) } catch { /* no commits */ }
  if (head && !cur) add(head, 'HEAD')
  for (const b of await git.listBranches({ fs, dir })) {
    try { add(await git.resolveRef({ fs, dir, ref: b }), b === cur ? 'HEAD -> ' + b : b) } catch { /* empty */ }
  }
  for (const t of await git.listTags({ fs, dir })) {
    try { add(await peel(await git.resolveRef({ fs, dir, ref: t })), 'tag: ' + t) } catch { /* ignore */ }
  }
  // HEAD -> branch first, like git
  for (const [k, v] of map) map.set(k, v.sort((a, b) => (b.startsWith('HEAD') ? 1 : 0) - (a.startsWith('HEAD') ? 1 : 0)))
  return map
}

const dec = new TextDecoder()
async function headText(file: string, ref = 'HEAD'): Promise<string | null> {
  try {
    const oid = await git.resolveRef({ fs, dir, ref })
    const { blob } = await git.readBlob({ fs, dir, oid, filepath: file })
    return dec.decode(blob)
  } catch { return null }
}
async function indexText(file: string): Promise<string | null> {
  try {
    // The STAGE() walker's entry.content() is a documented no-op ("cannot get content
    // for an index entry") — it always resolves undefined. Read the blob oid instead
    // and fetch its content directly.
    const rows = await git.walk({
      fs, dir, trees: [git.STAGE()],
      map: async (fp, [e]) => (fp === file && e ? e.oid() : undefined),
    })
    const oid = rows.find(Boolean) as string | undefined
    if (!oid) return null
    const { blob } = await git.readBlob({ fs, dir, oid })
    return dec.decode(blob)
  } catch { return null }
}
async function workText(file: string): Promise<string | null> {
  try { return (await pfs.readFile(join(ROOT, file), 'utf8')) as string } catch { return null }
}

export function unifiedDiff(a: string, b: string, name: string): string[] {
  const split = (t: string) => (t === '' ? [] : t.replace(/\n$/, '').split('\n'))
  const A = split(a), B = split(b)
  const n = A.length, m = B.length
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const out: string[] = [c.cyan(`--- a/${name}`), c.cyan(`+++ b/${name}`)]
  let i = 0, j = 0
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { out.push(' ' + A[i]); i++; j++ }
    else if (i < n && (j === m || L[i + 1][j] >= L[i][j + 1])) out.push(c.red('-' + A[i++]))
    else out.push(c.green('+' + B[j++]))
  }
  return out
}

export async function diffFor(file: string, staged: boolean) {
  const [a, b] = staged ? [await headText(file), await indexText(file)] : [await indexText(file), await workText(file)]
  return unifiedDiff(a ?? '', b ?? '', file)
}

/** Flags that take a value (`-m "msg"`), so the value isn't mistaken for a path or branch. */
const VALUE_FLAGS = ['-m', '--message', '-am', '-n']

export async function runGit(args: string[], io: ShellIO): Promise<void> {
  const out = (s = '') => io.write(s.replace(/\r?\n/g, '\r\n') + '\r\n')
  const fail = (s: string) => { io.onFail?.(); out(c.red(s)) }
  const [cmd, ...rest] = args
  const flag = (...f: string[]) => rest.some(a => f.includes(a))
  const value = (...f: string[]) => { const i = rest.findIndex(a => f.includes(a)); return i >= 0 ? rest[i + 1] : undefined }
  const pos = rest.filter((a, i) => !a.startsWith('-') && !(i > 0 && VALUE_FLAGS.includes(rest[i - 1])))
  const short = (oid: string) => oid.slice(0, 7)
  const headOid = async () => { try { return await git.resolveRef({ fs, dir, ref: 'HEAD' }) } catch { return null } }

  if (!cmd || cmd === 'help' || cmd === '--help') return out(GIT_HELP)
  if (!GIT_COMMANDS.includes(cmd) && cmd !== '--version') {
    io.onFail?.()
    return io.write(c.red(`git: '${cmd}' is not supported here. Type `) + c.cmd('git help') + c.red(' for the list of commands.') + '\r\n')
  }
  if (cmd === 'version' || cmd === '--version') return out('git version 2.x (isomorphic-git)')
  if (cmd === 'init') {
    await git.init({ fs, dir, defaultBranch: 'main' })
    io.onFsChange()
    return out(`Initialized empty Git repository in ${dir}/.git/`)
  }
  if (!(await isRepo())) return fail('fatal: not a git repository (run `git init` first)')

  switch (cmd) {
    case 'status': {
      const br = await currentBranch()
      const head = await headOid()
      out(br ? `On branch ${br}` : c.red(`HEAD detached at ${head ? short(head) : '?'}`))
      const ms = await mergeState()
      if (ms) {
        out(ms.conflicts.length
          ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)'
          : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)')
      }
      const conflicts = ms?.conflicts ?? []
      const rows = (await statusRows()).filter(r => !conflicts.includes(r.file))
      const staged: string[] = [], unstaged: string[] = [], untracked: string[] = []
      for (const r of rows) {
        if (r.head === 0 && r.workdir === 2 && r.stage === 0) { untracked.push(r.file); continue }
        if (r.stage !== r.head || (r.stage === 0 && r.head === 1)) {
          const kind = r.head === 0 ? 'new file:   ' : r.stage === 0 ? 'deleted:    ' : 'modified:   '
          if (!(r.head === 1 && r.stage === 1)) staged.push(kind + r.file)
        }
        if (r.workdir !== r.stage && !(r.head === 0 && r.stage === 0)) unstaged.push((r.workdir === 0 ? 'deleted:    ' : 'modified:   ') + r.file)
      }
      if (staged.length) { out('\nChanges to be committed:'); staged.forEach(s => out('\t' + c.green(s))) }
      if (conflicts.length) { out('\nUnmerged paths:\n  (use "git add <file>..." to mark resolution)'); conflicts.forEach(f => out('\t' + c.red('both modified:   ' + f))) }
      if (unstaged.length) { out('\nChanges not staged for commit:'); unstaged.forEach(s => out('\t' + c.red(s))) }
      if (untracked.length) { out('\nUntracked files:'); untracked.forEach(s => out('\t' + c.red(s))) }
      if (!rows.length && !conflicts.length) out('nothing to commit, working tree clean')
      return
    }
    case 'add': {
      if (!pos.length) return out('Nothing specified, nothing added.')
      const all = await walk(dir)
      const rows = await git.statusMatrix({ fs, dir })
      const deleted = rows.filter(r => r[2] === 0).map(r => r[0] as string)
      await stagePaths(expand(pos, [...all, ...deleted]))
      return io.onFsChange()
    }
    case 'rm': {
      for (const p of pos) {
        await git.remove({ fs, dir, filepath: p })
        if (!flag('--cached')) { try { await pfs.unlink(join(ROOT, p)) } catch { /* ignore */ } }
        out(`rm '${p}'`)
      }
      return io.onFsChange()
    }
    case 'commit': {
      const amend = flag('--amend')
      const message = value('-m', '--message', '-am')
      const ms = await mergeState()
      if (!message && !amend && !ms) return fail('error: switch `m` requires a value (use: git commit -m "msg")')
      // -a: stage every tracked file (re-hashed, so even same-size edits made within a second are seen)
      if (flag('-a', '-am')) await stagePaths(await git.listFiles({ fs, dir }))
      const oid = await commitAll(message, { amend })
      out(`[${(await currentBranch()) ?? 'detached HEAD'} ${short(oid)}] ${await subjectOf(oid)}`)
      return io.onFsChange()
    }
    case 'log': {
      const n = value('-n')
      const depth = n ? parseInt(n) : undefined
      const deco = await decorations()
      let commits: LogEntry[]
      try {
        const refs = flag('--all') ? [...await git.listBranches({ fs, dir }), ...(await headOid() ? ['HEAD'] : [])] : [pos[0] ? await resolveRev(pos[0]) : 'HEAD']
        commits = await history(refs, depth)
      } catch (e: any) {
        if (pos[0]) throw e
        return fail('fatal: your current branch has no commits yet')
      }
      for (const cm of commits) {
        const d = deco.get(cm.oid)
        const tag = d ? ' ' + c.yellow('(') + d.map(l => l.startsWith('tag:') ? c.yellow(l) : l.startsWith('HEAD') ? c.cyan(l) : c.green(l)).join(c.yellow(', ')) + c.yellow(')') : ''
        if (flag('--oneline')) out(`${c.yellow(short(cm.oid))}${tag} ${cm.commit.message.split('\n')[0]}`)
        else {
          out(c.yellow(`commit ${cm.oid}`) + tag)
          if (cm.commit.parent.length > 1) out(`Merge: ${cm.commit.parent.map(short).join(' ')}`)
          out(`Author: ${cm.commit.author.name} <${cm.commit.author.email}>`)
          out(`Date:   ${new Date(cm.commit.author.timestamp * 1000).toString()}\n`)
          out(cm.commit.message.trim().split('\n').map(l => '    ' + l).join('\n') + '\n')
        }
      }
      return
    }
    case 'diff': {
      const staged = flag('--staged', '--cached')
      const rows = await statusRows()
      const files = pos.length ? pos : rows.map(r => r.file)
      let any = false
      for (const f of files) {
        const d = await diffFor(f, staged)
        if (d.some(l => l.startsWith('\x1b[32m+') || l.startsWith('\x1b[31m-'))) { any = true; out(c.dim(`diff --git a/${f} b/${f}`)); d.forEach(l => out(l)) }
      }
      if (!any) out(c.dim('(no differences)'))
      return
    }
    case 'show': {
      const rev = pos[0] || 'HEAD'
      // `git show <commit>:<file>` prints that file as it was in the commit
      const colon = rev.indexOf(':')
      if (colon >= 0) {
        const text = await headText(rev.slice(colon + 1), await resolveRev(rev.slice(0, colon) || 'HEAD'))
        if (text === null) return fail(`fatal: path '${rev.slice(colon + 1)}' does not exist in '${rev.slice(0, colon)}'`)
        return out(text.replace(/\n$/, ''))
      }
      // annotated tags show the tag itself first
      try {
        const { tag } = await git.readTag({ fs, dir, oid: await git.resolveRef({ fs, dir, ref: rev }) })
        out(c.yellow(`tag ${tag.tag}`))
        out(`Tagger: ${tag.tagger.name} <${tag.tagger.email}>\n`)
        out(tag.message.trim() + '\n')
      } catch { /* not an annotated tag */ }
      const oid = await resolveRev(rev)
      const { commit } = await git.readCommit({ fs, dir, oid })
      const d = (await decorations()).get(oid)
      out(c.yellow(`commit ${oid}`) + (d ? c.yellow(` (${d.join(', ')})`) : ''))
      out(`Author: ${commit.author.name} <${commit.author.email}>`)
      out(`Date:   ${new Date(commit.author.timestamp * 1000).toString()}\n`)
      out(commit.message.trim().split('\n').map(l => '    ' + l).join('\n') + '\n')
      if (commit.parent.length > 1) return
      for (const f of await filesChangedIn(oid)) {
        const before = commit.parent[0] ? await headText(f, commit.parent[0]) : null
        const after = await headText(f, oid)
        out(c.dim(`diff --git a/${f} b/${f}`))
        unifiedDiff(before ?? '', after ?? '', f).forEach(l => out(l))
      }
      return
    }
    case 'branch': {
      const cur = await currentBranch()
      if (flag('-d', '-D', '--delete')) {
        for (const b of pos) {
          if (b === cur) { fail(`error: Cannot delete branch '${b}' checked out at '${dir}'`); continue }
          let tip: string
          try { tip = await git.resolveRef({ fs, dir, ref: 'refs/heads/' + b }) } catch { fail(`error: branch '${b}' not found.`); continue }
          const head = await headOid()
          const merged = head !== null && (tip === head || await git.isDescendent({ fs, dir, oid: head, ancestor: tip, depth: -1 }))
          if (!merged && !flag('-D')) {
            fail(`error: The branch '${b}' is not fully merged.\nIf you are sure you want to delete it, run 'git branch -D ${b}'.`)
            continue
          }
          await git.deleteBranch({ fs, dir, ref: b })
          out(`Deleted branch ${b} (was ${short(tip)}).`)
        }
        return io.onFsChange()
      }
      if (flag('-m', '--move')) {
        const [from, to] = pos.length > 1 ? pos : [cur, pos[0]]
        if (!from || !to) return fail('usage: git branch -m [old] <new>')
        await git.renameBranch({ fs, dir, oldref: from, ref: to, checkout: from === cur })
        return io.onFsChange()
      }
      if (pos.length) {
        if (!(await headOid())) return fail(`fatal: not a valid object name: 'main' (make a commit first)`)
        await git.branch({ fs, dir, ref: pos[0], object: pos[1] ? await resolveRev(pos[1]) : undefined })
        return io.onFsChange()
      }
      if (!cur) { const h = await headOid(); if (h) out(c.green(`* (HEAD detached at ${short(h)})`)) }
      for (const b of await git.listBranches({ fs, dir })) out(b === cur ? c.green('* ' + b) : '  ' + b)
      return
    }
    case 'checkout':
    case 'switch': {
      if (await mergeState()) return fail('error: you need to finish your merge first (commit it, or run git merge --abort)')
      const create = flag('-b', '-c', '-B', '--create')
      const ref = pos[0]
      if (!ref) return fail(cmd === 'switch' ? 'fatal: missing branch name (use: git switch <branch>)' : 'error: specify a branch or commit')
      const branches = await git.listBranches({ fs, dir })
      if (create) {
        if (branches.includes(ref)) return fail(`fatal: a branch named '${ref}' already exists`)
        if (!(await headOid())) return fail('fatal: you need at least one commit before creating a branch')
        await git.branch({ fs, dir, ref, object: pos[1] ? await resolveRev(pos[1]) : undefined })
        await git.checkout({ fs, dir, ref })
        io.onFsChange()
        return out(`Switched to a new branch '${ref}'`)
      }
      if (branches.includes(ref)) {
        if (ref === (await currentBranch())) return out(`Already on '${ref}'`)
        await git.checkout({ fs, dir, ref })
        io.onFsChange()
        return out(`Switched to branch '${ref}'`)
      }
      // `git checkout -- file` / `git checkout file`: discard edits, like git restore
      if (cmd === 'checkout' && (flag('--') || (await git.listFiles({ fs, dir })).includes(ref))) {
        await discardPaths(pos)
        out(`Updated ${pos.length} path${pos.length === 1 ? '' : 's'} from the index`)
        return io.onFsChange()
      }
      if (cmd === 'switch' && !flag('--detach', '-d')) {
        return fail(`fatal: invalid reference: ${ref}\n(to look at an old commit, use git switch --detach <commit> or git checkout <commit>)`)
      }
      const oid = await resolveRev(ref)
      await git.checkout({ fs, dir, ref: oid })
      io.onFsChange()
      out(`Note: switching to '${ref}'.\n\nYou are in 'detached HEAD' state. You can look around and make experimental\ncommits, but they don't belong to any branch.\nTo get back, run: git switch main\n`)
      return out(`HEAD is now at ${short(oid)} ${await subjectOf(oid)}`)
    }
    case 'merge': {
      const ms = await mergeState()
      if (flag('--abort')) {
        if (!ms) return fail('fatal: There is no merge to abort (MERGE_HEAD missing).')
        await git.abortMerge({ fs, dir })
        // files the merge brought in from the other branch don't exist in HEAD: remove them again
        const inHead = new Set(await git.listFiles({ fs, dir, ref: 'HEAD' }))
        for (const f of lines(await readGitFile('LG_MERGE_NEW'))) {
          if (inHead.has(f)) continue
          try { await git.remove({ fs, dir, filepath: f }) } catch { /* not staged */ }
          try { await pfs.unlink(join(ROOT, f)) } catch { /* gone */ }
        }
        await clearMergeState()
        io.onFsChange()
        return out('Merge aborted. Everything is back to how it was before the merge.')
      }
      if (ms) return fail('fatal: You have not concluded your merge. Fix the conflicts and commit, or run git merge --abort.')
      const theirs = pos[0]
      if (!theirs) return fail('fatal: no branch specified (use: git merge <branch>)')
      const ours = await currentBranch()
      if (!ours) return fail('fatal: you are in detached HEAD; switch to a branch before merging')
      if (await hasTrackedChanges()) return fail('error: Your local changes would be overwritten by merge.\nPlease commit or stash them before you merge.')
      const theirOid = await resolveRev(theirs)
      const before = (await headOid())!
      const untrackedBefore = new Set((await statusRows()).filter(r => r.head === 0 && r.stage === 0).map(r => r.file))
      const theirRef = (await git.listBranches({ fs, dir })).includes(theirs) || (await git.listTags({ fs, dir })).includes(theirs) ? theirs : theirOid
      try {
        // abortOnConflict: false leaves conflict markers in the working directory instead of giving up
        const r = await git.merge({ fs, dir, ours, theirs: theirRef, author: await author(), message: `Merge branch '${theirs}' into ${ours}`, abortOnConflict: false })
        if (r.alreadyMerged) return out('Already up to date.')
        await git.checkout({ fs, dir, ref: ours })
        io.onFsChange()
        if (r.fastForward) {
          out(`Updating ${short(before)}..${short(theirOid)}\nFast-forward`)
          for (const f of await filesBetween(before, theirOid)) out(' ' + f)
        } else out("Merge made by the 'ort' strategy.")
        return
      } catch (e: any) {
        if (e?.code !== 'MergeConflictError') throw e
        const conflicts: string[] = e.data.filepaths
        const changed = (await statusRows()).filter(r => !conflicts.includes(r.file) && r.workdir !== r.stage).map(r => r.file)
        await stagePaths(changed)
        await writeGitFile('MERGE_HEAD', theirOid + '\n')
        await writeGitFile('MERGE_MSG', `Merge branch '${theirs}' into ${ours}\n`)
        await writeGitFile('LG_CONFLICTS', conflicts.join('\n'))
        await writeGitFile('LG_MERGE_NEW', changed.filter(f => !untrackedBefore.has(f)).join('\n'))
        io.onFsChange()
        for (const f of conflicts) out(`Auto-merging ${f}\n${c.red('CONFLICT (content): Merge conflict in ' + f)}`)
        return out('Automatic merge failed; fix conflicts and then commit the result.')
      }
    }
    case 'cherry-pick':
    case 'revert': {
      if (!pos[0]) return fail(`usage: git ${cmd} <commit>`)
      const br = await currentBranch()
      if (!br) return fail(`error: switch to a branch before you ${cmd}`)
      if (await mergeState()) return fail('error: you need to finish your merge first')
      if (await hasTrackedChanges()) return fail(`error: your local changes would be overwritten by ${cmd}.\nPlease commit or stash them first.`)
      const oid = await resolveRev(pos[0])
      const { commit } = await git.readCommit({ fs, dir, oid })
      if (commit.parent.length > 1) return fail(`error: commit ${short(oid)} is a merge; ${cmd} of merge commits isn't supported here`)
      let pick = oid
      if (cmd === 'revert') {
        if (!commit.parent.length) return fail('error: cannot revert the very first commit')
        // A revert is a cherry-pick of the opposite change: a commit whose parent is the
        // commit being reverted and whose tree is that commit's parent.
        const parent = await git.readCommit({ fs, dir, oid: commit.parent[0] })
        const who = { ...(await author()), timestamp: Math.floor(Date.now() / 1000), timezoneOffset: new Date().getTimezoneOffset() }
        pick = await git.writeCommit({
          fs, dir,
          commit: {
            message: `Revert "${commit.message.split('\n')[0]}"\n\nThis reverts commit ${oid}.\n`,
            tree: parent.commit.tree, parent: [oid], author: who, committer: who,
          },
        })
      }
      try {
        const n = await git.cherryPick({ fs, dir, oid: pick, committer: await author() })
        io.onFsChange()
        return out(`[${br} ${short(n)}] ${await subjectOf(n)}`)
      } catch (e: any) {
        if (e?.code !== 'MergeConflictError') throw e
        const why = cmd === 'revert' ? 'later commits changed the same lines' : 'this branch changed the same lines differently'
        return fail(`error: could not ${cmd} ${short(oid)}: ${why} (${e.data.filepaths.join(', ')}).\nNothing was changed.`)
      }
    }
    case 'reset': {
      const mode = flag('--hard') ? 'hard' : flag('--soft') ? 'soft' : 'mixed'
      let target: string | null = null
      if (pos[0]) {
        const isPath = (await walk(dir)).includes(pos[0]) || (await git.listFiles({ fs, dir })).includes(pos[0])
        if (!isPath) target = await resolveRev(pos[0])
      } else if (mode !== 'mixed') target = await headOid()
      if (!target) {
        // `git reset [paths]`: unstage, the old-fashioned way
        const files = pos.length ? pos : (await statusRows()).map(r => r.file)
        await unstagePaths(files)
        return io.onFsChange()
      }
      const br = await currentBranch()
      const trackedBefore = await git.listFiles({ fs, dir })
      await git.writeRef({ fs, dir, ref: br ? 'refs/heads/' + br : 'HEAD', value: target, force: true })
      if (mode === 'mixed') {
        const inTarget = await git.listFiles({ fs, dir, ref: target })
        for (const f of new Set([...trackedBefore, ...inTarget])) await git.resetIndex({ fs, dir, filepath: f, ref: target })
        const changed = (await statusRows()).filter(r => r.head === 1 && r.workdir !== r.head).map(r => r.file)
        if (changed.length) out('Unstaged changes after reset:\n' + changed.map(f => 'M\t' + f).join('\n'))
      } else if (mode === 'hard') {
        await clearMergeState()
        await git.checkout({ fs, dir, ref: br ?? target, force: true })
        const keep = new Set(await git.listFiles({ fs, dir, ref: target }))
        for (const f of trackedBefore) {
          if (keep.has(f)) continue
          try { await git.remove({ fs, dir, filepath: f }) } catch { /* ignore */ }
          try { await pfs.unlink(join(ROOT, f)) } catch { /* gone */ }
        }
        out(`HEAD is now at ${short(target)} ${await subjectOf(target)}`)
      }
      return io.onFsChange()
    }
    case 'stash': {
      await ensureIdentity()
      const sub = pos[0] ?? 'push'
      const idxArg = pos[1] ?? 'stash@{0}'
      const refIdx = parseInt(/\d+/.exec(idxArg)?.[0] ?? '0')
      if (sub === 'push' || sub === 'save') {
        if (!(await statusRows()).some(r => !(r.head === 0 && r.stage === 0))) return out('No local changes to save')
        const head = (await headOid())!
        await git.stash({ fs, dir, op: 'push', message: value('-m', '--message') })
        io.onFsChange()
        return out(`Saved working directory and index state WIP on ${(await currentBranch()) ?? 'HEAD'}: ${short(head)} ${await subjectOf(head)}`)
      }
      if (sub === 'list') {
        for (const l of (await git.stash({ fs, dir, op: 'list' })) as unknown as string[]) out(l)
        return
      }
      if (sub === 'pop' || sub === 'apply' || sub === 'drop') {
        const list = (await git.stash({ fs, dir, op: 'list' })) as unknown as string[]
        if (!list.length) return fail('No stash entries found.')
        if (refIdx >= list.length) return fail(`error: stash@{${refIdx}} is not a valid reference`)
        await git.stash({ fs, dir, op: sub, refIdx })
        io.onFsChange()
        if (sub === 'apply') return out(`Applied stash@{${refIdx}}`)
        return out(`Dropped stash@{${refIdx}}`)
      }
      if (sub === 'clear') { await git.stash({ fs, dir, op: 'clear' }); return io.onFsChange() }
      return fail(`error: unknown stash command '${sub}'`)
    }
    case 'tag': {
      if (flag('-d', '--delete')) {
        for (const t of pos) {
          const oid = await git.resolveRef({ fs, dir, ref: 'refs/tags/' + t }).catch(() => null)
          if (!oid) { fail(`error: tag '${t}' not found.`); continue }
          await git.deleteTag({ fs, dir, ref: t })
          out(`Deleted tag '${t}' (was ${short(oid)})`)
        }
        return io.onFsChange()
      }
      if (!pos.length) { for (const t of await git.listTags({ fs, dir })) out(t); return }
      const name = pos[0]
      if ((await git.listTags({ fs, dir })).includes(name)) return fail(`fatal: tag '${name}' already exists`)
      const object = await resolveRev(pos[1] ?? 'HEAD')
      const message = value('-m', '--message')
      if (flag('-a', '--annotate') || message) {
        if (!message) return fail('error: an annotated tag needs a message (use: git tag -a <name> -m "msg")')
        const who = { ...(await author()), timestamp: Math.floor(Date.now() / 1000), timezoneOffset: new Date().getTimezoneOffset() }
        await git.annotatedTag({ fs, dir, ref: name, object, message, tagger: who })
      } else await git.tag({ fs, dir, ref: name, object })
      return io.onFsChange()
    }
    case 'config': {
      const key = pos[0], val = pos[1]
      if (!key) return out('usage: git config <key> [value]')
      if (val !== undefined) await git.setConfig({ fs, dir, path: key, value: val })
      else out(String((await git.getConfig({ fs, dir, path: key })) ?? ''))
      return
    }
    case 'restore': {
      if (flag('--staged')) await unstagePaths(pos)
      else await discardPaths(pos)
      return io.onFsChange()
    }
    case 'ls-files': { (await git.listFiles({ fs, dir })).forEach(f => out(f)); return }
    case 'rev-parse': {
      const oid = await resolveRev(pos[0] ?? 'HEAD')
      return out(flag('--short') ? short(oid) : oid)
    }
    default:
      fail(`git: '${cmd}' is not supported here.`) // unreachable while GIT_COMMANDS matches this switch
  }
}
