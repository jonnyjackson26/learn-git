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

export async function initWorkspace() {
  await mkdirp(ROOT)
  if ((await pfs.readdir(ROOT)).length === 0) {
    await pfs.writeFile(join(ROOT, 'README.md'), '# Welcome to Learn Git\n\nA fully client-side VS Code-style editor.\n\n- Files live in IndexedDB\n- Open the terminal with **Ctrl+`** and run `git init`\n- Switch themes with the button in the bottom-right corner\n')
    await pfs.writeFile(join(ROOT, 'hello.ts'), 'export function greet(name: string): string {\n  return `Hello, ${name}!`\n}\n\nconsole.log(greet("world"))\n')
  }
}

const langByExt: Record<string, string> = {
  ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript', mjs: 'javascript', json: 'json',
  md: 'markdown', html: 'html', css: 'css', scss: 'scss', py: 'python', rs: 'rust', go: 'go', java: 'java',
  c: 'c', h: 'c', cpp: 'cpp', cs: 'csharp', sh: 'shell', yml: 'yaml', yaml: 'yaml', xml: 'xml', sql: 'sql',
  rb: 'ruby', php: 'php', txt: 'plaintext',
}
export const langOf = (p: string) => langByExt[p.split('.').pop()?.toLowerCase() || ''] || 'plaintext'
