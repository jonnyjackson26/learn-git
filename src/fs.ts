import LightningFS from '@isomorphic-git/lightning-fs'

export const lfs = new LightningFS('learn-git')
export const pfs = lfs.promises
export const ROOT = '/workspace'

export interface FsNode {
  name: string
  path: string
  isDir: boolean
  children?: FsNode[]
}

export const join = (a: string, b: string) => (a.endsWith('/') ? a + b : a + '/' + b)
export const dirname = (p: string) => p.replace(/\/[^/]*$/, '') || '/'
export const basename = (p: string) => p.split('/').pop() || p

export async function exists(p: string) {
  try { await pfs.stat(p); return true } catch { return false }
}

export async function mkdirp(p: string) {
  const parts = p.split('/').filter(Boolean)
  let cur = ''
  for (const part of parts) {
    cur += '/' + part
    if (!(await exists(cur))) await pfs.mkdir(cur)
  }
}

export async function rmrf(p: string) {
  const st = await pfs.stat(p)
  if (st.isDirectory()) {
    for (const c of await pfs.readdir(p)) await rmrf(join(p, c))
    await pfs.rmdir(p)
  } else await pfs.unlink(p)
}

export async function copyRec(from: string, to: string) {
  const st = await pfs.stat(from)
  if (st.isDirectory()) {
    await mkdirp(to)
    for (const c of await pfs.readdir(from)) await copyRec(join(from, c), join(to, c))
  } else {
    await mkdirp(dirname(to))
    await pfs.writeFile(to, (await pfs.readFile(from)) as Uint8Array)
  }
}

export async function readTree(dir: string): Promise<FsNode[]> {
  const names = (await pfs.readdir(dir)).filter(n => n !== '.git' || dir !== ROOT ? true : true)
  const nodes: FsNode[] = []
  for (const name of names) {
    const path = join(dir, name)
    const st = await pfs.stat(path)
    const isDir = st.isDirectory()
    nodes.push({ name, path, isDir, children: isDir ? await readTree(path) : undefined })
  }
  return nodes.sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1))
}

/** A full copy of the workspace (including .git): path -> file bytes, or null for a folder. */
export type WsCopy = Map<string, Uint8Array | null>

export async function captureWs(dir = ROOT, out: WsCopy = new Map()): Promise<WsCopy> {
  for (const name of await pfs.readdir(dir)) {
    const p = join(dir, name)
    if ((await pfs.stat(p)).isDirectory()) { out.set(p, null); await captureWs(p, out) }
    else out.set(p, (await pfs.readFile(p)) as Uint8Array)
  }
  return out
}

const sameBytes = (a: Uint8Array | null | undefined, b: Uint8Array | null | undefined) => {
  if (a === b) return true
  if (!a || !b || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

export function sameWs(a: WsCopy, b: WsCopy) {
  if (a.size !== b.size) return false
  for (const [p, v] of a) { if (!b.has(p) || !sameBytes(v, b.get(p))) return false }
  return true
}

/** Make the workspace match `target`, touching only what differs. Returns the paths that changed. */
export async function restoreWs(target: WsCopy): Promise<string[]> {
  const cur = await captureWs()
  const changed: string[] = []
  const isDir = (m: WsCopy, p: string) => m.get(p) === null
  // remove what shouldn't be there; reverse order puts children before their folder
  for (const p of [...cur.keys()].sort().reverse()) {
    if (target.has(p) && isDir(target, p) === isDir(cur, p)) continue
    if (isDir(cur, p)) await pfs.rmdir(p); else await pfs.unlink(p)
    changed.push(p)
  }
  // create / overwrite; sorted order puts folders before their children
  for (const p of [...target.keys()].sort()) {
    const v = target.get(p)!
    const had = cur.has(p) && isDir(cur, p) === (v === null)
    if (v === null) { if (!had) { await pfs.mkdir(p); changed.push(p) } }
    else if (!had || !sameBytes(cur.get(p), v)) { await pfs.writeFile(p, v); changed.push(p) }
  }
  await (pfs as any).flush?.()
  return changed
}

export async function initWorkspace() {
  await mkdirp(ROOT)
}

const langByExt: Record<string, string> = {
  ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript', mjs: 'javascript', json: 'json',
  md: 'markdown', html: 'html', css: 'css', scss: 'scss', py: 'python', rs: 'rust', go: 'go', java: 'java',
  c: 'c', h: 'c', cpp: 'cpp', cs: 'csharp', sh: 'shell', yml: 'yaml', yaml: 'yaml', xml: 'xml', sql: 'sql',
  rb: 'ruby', php: 'php', txt: 'plaintext',
}
export const langOf = (p: string) => langByExt[p.split('.').pop()?.toLowerCase() || ''] || 'plaintext'
