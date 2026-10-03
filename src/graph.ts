import git from 'isomorphic-git'
import { lfs, ROOT } from './fs'

const fs = lfs
const dir = ROOT

export interface GraphRow {
  oid: string
  message: string
  author: string
  time: number
  refs: string[]
  isHead: boolean
  lane: number
  /** lanes carrying a line into the top of this row (before merging into the node) */
  before: (string | null)[]
  /** lanes carrying a line out of the bottom of this row */
  after: (string | null)[]
  /** parent edges leaving the node: target lane in the row below */
  parentLanes: number[]
}

/** Load every local branch's history and lay it out as a lane-based graph, newest first. */
export async function loadGraph(limit = 200): Promise<GraphRow[]> {
  const branches = await git.listBranches({ fs, dir })
  let headOid: string | null = null
  try { headOid = await git.resolveRef({ fs, dir, ref: 'HEAD' }) } catch { /* no commits */ }
  let headBranch: string | null = null
  try { headBranch = (await git.currentBranch({ fs, dir })) || null } catch { /* ignore */ }

  const commits = new Map<string, { oid: string; parents: string[]; message: string; author: string; time: number }>()
  const refs = new Map<string, string[]>()
  for (const b of branches) {
    let tip: string
    try { tip = await git.resolveRef({ fs, dir, ref: b }) } catch { continue }
    refs.set(tip, [...(refs.get(tip) ?? []), b])
    for (const c of await git.log({ fs, dir, ref: b, depth: limit })) {
      if (!commits.has(c.oid)) commits.set(c.oid, {
        oid: c.oid, parents: c.commit.parent, message: c.commit.message.split('\n')[0],
        author: c.commit.author.name, time: c.commit.author.timestamp,
      })
    }
  }
  // detached HEAD: its commits may not be on any branch, so load them too
  if (headOid && !headBranch) {
    for (const c of await git.log({ fs, dir, ref: headOid, depth: limit })) {
      if (!commits.has(c.oid)) commits.set(c.oid, {
        oid: c.oid, parents: c.commit.parent, message: c.commit.message.split('\n')[0],
        author: c.commit.author.name, time: c.commit.author.timestamp,
      })
    }
    refs.set(headOid, ['HEAD', ...(refs.get(headOid) ?? [])])
  }
  // tags (annotated tags point at a tag object, so follow it to the commit)
  for (const t of await git.listTags({ fs, dir })) {
    try {
      let oid = await git.resolveRef({ fs, dir, ref: 'refs/tags/' + t })
      try { oid = (await git.readTag({ fs, dir, oid })).tag.object } catch { /* lightweight tag */ }
      if (commits.has(oid)) refs.set(oid, [...(refs.get(oid) ?? []), 'tag: ' + t])
    } catch { /* ignore */ }
  }

  // topological order (children before parents), newest first among ready commits
  const childCount = new Map<string, number>()
  for (const c of commits.values()) for (const p of c.parents) if (commits.has(p)) childCount.set(p, (childCount.get(p) ?? 0) + 1)
  const ready = [...commits.values()].filter(c => !childCount.get(c.oid))
  const order: typeof ready = []
  while (ready.length) {
    ready.sort((a, b) => b.time - a.time)
    const c = ready.shift()!
    order.push(c)
    for (const p of c.parents) {
      if (!commits.has(p)) continue
      const n = (childCount.get(p) ?? 1) - 1
      childCount.set(p, n)
      if (n === 0) ready.push(commits.get(p)!)
    }
  }

  const rows: GraphRow[] = []
  let lanes: (string | null)[] = []
  for (const c of order) {
    const before = [...lanes]
    let lane = lanes.indexOf(c.oid)
    if (lane === -1) { lane = lanes.indexOf(null); if (lane === -1) lane = lanes.length; lanes[lane] = c.oid }
    // every lane that was waiting for this commit ends here
    const next = lanes.map(l => (l === c.oid ? null : l))
    const parents = c.parents.filter(p => commits.has(p))
    const parentLanes: number[] = []
    parents.forEach((p, i) => {
      let t = next.indexOf(p)
      if (t === -1) {
        t = i === 0 ? lane : next.indexOf(null)
        if (t === -1 || (i > 0 && t === lane && next[t] !== null)) t = next.length
        next[t] = p
      }
      parentLanes.push(t)
    })
    while (next.length && next[next.length - 1] === null) next.pop()
    const names = refs.get(c.oid) ?? []
    rows.push({
      oid: c.oid, message: c.message, author: c.author, time: c.time,
      refs: names, isHead: c.oid === headOid, lane, before, after: [...next], parentLanes,
    })
    lanes = next
  }
  return rows
}
