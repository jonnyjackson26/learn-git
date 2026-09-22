import git from 'isomorphic-git'
import { lfs, pfs, ROOT, join } from './fs'

const fs = lfs
const dir = ROOT

export interface ShellIO {
  write: (s: string) => void
  onFsChange: () => void
}

const c = {
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
}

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

export const HELP = `Only git commands are allowed in this terminal (isomorphic-git, local operations).

  git init | status | add <paths|.> | rm <paths> | commit -m <msg> [-a]
  git log [--oneline] [-n N] | diff [--staged] | branch [-d] [name]
  git checkout [-b] <ref> | switch [-c] <branch> | merge <branch> | tag [name]
  git config [--get] <key> [value] | restore [--staged] <paths> | reset [paths]
  git show [ref] | ls-files | rev-parse HEAD | version

  clear  -  clear the screen      help  -  show this message
  continue (or c)  -  go to the next level once its goals are met`

async function author() {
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
export async function commitAll(message: string) {
  return git.commit({ fs, dir, message, author: await author() })
}
export const currentBranch = async () => {
  try { return (await git.currentBranch({ fs, dir, fullname: false })) || null } catch { return null }
}
export const isRepo = async () => {
  try { await pfs.stat(join(ROOT, '.git')); return true } catch { return false }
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
  const A = a.split('\n'), B = b.split('\n')
  const n = A.length, m = B.length
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const out: string[] = [c.cyan(`--- a/${name}`), c.cyan(`+++ b/${name}`)]
  let i = 0, j = 0
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { out.push(' ' + A[i]); i++; j++ }
    else if (j < m && (i === n || L[i][j + 1] >= L[i + 1][j])) out.push(c.green('+' + B[j++]))
    else out.push(c.red('-' + A[i++]))
  }
  return out
}

export async function diffFor(file: string, staged: boolean) {
  const [a, b] = staged ? [await headText(file), await indexText(file)] : [await indexText(file), await workText(file)]
  return unifiedDiff(a ?? '', b ?? '', file)
}

export async function runGit(args: string[], io: ShellIO): Promise<void> {
  const out = (s = '') => io.write(s.replace(/\r?\n/g, '\r\n') + '\r\n')
  const [cmd, ...rest] = args
  const flag = (...f: string[]) => rest.some(a => f.includes(a))
  const pos = rest.filter(a => !a.startsWith('-'))

  if (!cmd || cmd === 'help' || cmd === '--help') return out(HELP)
  if (cmd === 'version' || cmd === '--version') return out('git version 2.x (isomorphic-git)')
  if (cmd === 'init') {
    await git.init({ fs, dir, defaultBranch: 'main' })
    io.onFsChange()
    return out(`Initialized empty Git repository in ${dir}/.git/`)
  }
  if (!(await isRepo())) return out(c.red('fatal: not a git repository (run `git init` first)'))

  switch (cmd) {
    case 'status': {
      const br = await currentBranch()
      out(`On branch ${br ?? '(detached)'}`)
      const rows = await statusRows()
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
      if (unstaged.length) { out('\nChanges not staged for commit:'); unstaged.forEach(s => out('\t' + c.red(s))) }
      if (untracked.length) { out('\nUntracked files:'); untracked.forEach(s => out('\t' + c.red(s))) }
      if (!rows.length) out('nothing to commit, working tree clean')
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
      const i = rest.findIndex(a => a === '-m' || a === '--message')
      const message = i >= 0 ? rest[i + 1] : undefined
      if (!message) return out(c.red('error: switch `m` requires a value (use: git commit -m "msg")'))
      if (flag('-a', '-am')) {
        const rows = await statusRows()
        await stagePaths(rows.filter(r => r.head === 1).map(r => r.file))
      }
      const oid = await commitAll(message)
      out(`[${(await currentBranch()) ?? 'HEAD'} ${oid.slice(0, 7)}] ${message}`)
      return io.onFsChange()
    }
    case 'log': {
      const nIdx = rest.indexOf('-n')
      const depth = nIdx >= 0 ? parseInt(rest[nIdx + 1]) : undefined
      let commits
      try { commits = await git.log({ fs, dir, depth }) } catch { return out(c.red('fatal: your current branch has no commits yet')) }
      for (const cm of commits) {
        if (flag('--oneline')) out(`${c.yellow(cm.oid.slice(0, 7))} ${cm.commit.message.split('\n')[0]}`)
        else {
          out(c.yellow(`commit ${cm.oid}`))
          out(`Author: ${cm.commit.author.name} <${cm.commit.author.email}>`)
          out(`Date:   ${new Date(cm.commit.author.timestamp * 1000).toString()}\n`)
          out('    ' + cm.commit.message.trim() + '\n')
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
      const oid = await git.resolveRef({ fs, dir, ref: pos[0] || 'HEAD' })
      const { commit } = await git.readCommit({ fs, dir, oid })
      out(c.yellow(`commit ${oid}`)); out(`Author: ${commit.author.name} <${commit.author.email}>`); out('\n    ' + commit.message.trim())
      return
    }
    case 'branch': {
      if (flag('-d', '-D')) { for (const b of pos) { await git.deleteBranch({ fs, dir, ref: b }); out(`Deleted branch ${b}`) } return }
      if (pos.length) { await git.branch({ fs, dir, ref: pos[0] }); return }
      const cur = await currentBranch()
      for (const b of await git.listBranches({ fs, dir })) out(b === cur ? c.green('* ' + b) : '  ' + b)
      return
    }
    case 'checkout':
    case 'switch': {
      const create = flag('-b', '-c', '-B')
      const ref = pos[0]
      if (!ref) return out(c.red('error: specify a branch'))
      if (create) await git.branch({ fs, dir, ref, checkout: true })
      else await git.checkout({ fs, dir, ref })
      io.onFsChange()
      return out(`Switched to${create ? ' a new' : ''} branch '${ref}'`)
    }
    case 'merge': {
      const r = await git.merge({ fs, dir, ours: (await currentBranch()) || 'main', theirs: pos[0], author: await author() })
      await git.checkout({ fs, dir, ref: (await currentBranch()) || 'main' })
      io.onFsChange()
      return out(r.alreadyMerged ? 'Already up to date.' : r.fastForward ? 'Fast-forward' : 'Merge made.')
    }
    case 'tag': {
      if (pos.length) { await git.tag({ fs, dir, ref: pos[0] }); return }
      for (const t of await git.listTags({ fs, dir })) out(t)
      return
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
    case 'reset': {
      const files = pos.length ? pos : (await statusRows()).map(r => r.file)
      await unstagePaths(files)
      return
    }
    case 'ls-files': { (await git.listFiles({ fs, dir })).forEach(f => out(f)); return }
    case 'rev-parse': { out(await git.resolveRef({ fs, dir, ref: pos[0] === 'HEAD' || !pos[0] ? 'HEAD' : pos[0] })); return }
    default:
      out(c.red(`git: '${cmd}' is not supported here. Type 'help' for the list of commands.`))
  }
}
