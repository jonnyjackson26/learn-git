import { useState } from 'react'
import { FsNode, ROOT } from './fs'
import { StatusRow } from './gitShell'
import { GraphRow } from './graph'
import {
  ChevronIcon, FileGlyph, NewFileIcon, NewFolderIcon, RefreshIcon, CheckIcon, PlusIcon, MinusIcon, UndoIcon,
} from './Icons'
import { MOD } from './platform'

export interface ExplorerActions {
  open: (p: string) => void
  toggle: (p: string) => void
  newFile: (dir: string) => void
  newFolder: (dir: string) => void
  refresh: () => void
  contextMenu: (e: React.MouseEvent, node: FsNode | null) => void
}

export type GitMark = Record<string, string>

function Row({ node, depth, a, expanded, active, marks }: {
  node: FsNode; depth: number; a: ExplorerActions; expanded: Set<string>; active: string | null; marks: GitMark
}) {
  const open = expanded.has(node.path)
  const rel = node.path.slice(ROOT.length + 1)
  const mark = node.isDir
    ? Object.keys(marks).some(f => f.startsWith(rel + '/')) ? '●' : ''
    : marks[rel] || ''
  const cls = mark ? 'g-' + (mark === '●' ? 'M' : mark) : ''
  return (
    <>
      <div
        className={'tree-row' + (active === node.path ? ' active' : '')}
        style={{ paddingLeft: 8 + depth * 12 }}
        onClick={() => (node.isDir ? a.toggle(node.path) : a.open(node.path))}
        onContextMenu={e => a.contextMenu(e, node)}
      >
        {node.isDir ? <ChevronIcon open={open} /> : <span style={{ width: 16, flex: 'none' }} />}
        {!node.isDir && <FileGlyph name={node.name} />}
        <span className={'tree-name ' + cls}>{node.name}</span>
        {mark && <span className={'tree-mark ' + cls}>{mark}</span>}
      </div>
      {node.isDir && open && node.children?.map(c => (
        <Row key={c.path} node={c} depth={depth + 1} a={a} expanded={expanded} active={active} marks={marks} />
      ))}
    </>
  )
}

export function Explorer(props: {
  tree: FsNode[]; expanded: Set<string>; active: string | null; a: ExplorerActions; marks: GitMark; style?: React.CSSProperties
}) {
  const { tree, expanded, active, a, marks, style } = props
  const rootOpen = expanded.has(ROOT)
  return (
    <div className="pane pane-files" style={style} onContextMenu={e => a.contextMenu(e, null)}>
            <div className="side-section" onClick={() => a.toggle(ROOT)}>
        <ChevronIcon open={rootOpen} />
        <b>WORKSPACE</b>
        <span className="spacer" />
        <span className="actions" onClick={e => e.stopPropagation()}>
          <button title="New File" onClick={() => a.newFile(ROOT)}><NewFileIcon /></button>
          <button title="New Folder" onClick={() => a.newFolder(ROOT)}><NewFolderIcon /></button>
          <button title="Refresh" onClick={a.refresh}><RefreshIcon /></button>
        </span>
      </div>
      {rootOpen && (
        <div className="tree">
          {tree.map(n => <Row key={n.path} node={n} depth={0} a={a} expanded={expanded} active={active} marks={marks} />)}
          {tree.length === 0 && <div className="empty-note">The workspace is empty. Create a file to get started.</div>}
        </div>
      )}
    </div>
  )
}

const LANE_COLORS = ['#4fc1ff', '#e2c08d', '#c586c0', '#73c991', '#f14c4c', '#ce9178', '#9cdcfe']
const LW = 12, RH = 22

export function GraphPane({ graph, isRepo, open, setOpen, style }: { graph: GraphRow[]; isRepo: boolean; open: boolean; setOpen: (o: boolean) => void; style?: React.CSSProperties }) {
  const lanes = graph.reduce((m, r) => Math.max(m, r.before.length, r.after.length, r.lane + 1), 1)
  const w = lanes * LW + 8
  const x = (l: number) => 10 + l * LW
  const col = (l: number) => LANE_COLORS[l % LANE_COLORS.length]
  const mid = RH / 2
  return (
    <div className="pane pane-graph" style={style}>
      <div className="side-section scm-head" onClick={() => setOpen(!open)}>
        <ChevronIcon open={open} /><b>GRAPH</b>{isRepo && <span className="badge">{graph.length}</span>}
      </div>
      {open && graph.map(r => (
        <div key={r.oid} className="graph-row"
          title={`${r.oid.slice(0, 7)} — ${r.author}, ${new Date(r.time * 1000).toLocaleString()}
${r.message}`}>
          <svg className="graph-svg" width={w} height={RH}>
            {r.before.map((o, j) => o && (
              <line key={'t' + j} x1={x(j)} y1={0} x2={x(o === r.oid ? r.lane : j)} y2={mid} stroke={col(j)} strokeWidth="1.6" />
            ))}
            {r.after.map((o, j) => o && r.before[j] === o && o !== r.oid && (
              <line key={'p' + j} x1={x(j)} y1={mid} x2={x(j)} y2={RH} stroke={col(j)} strokeWidth="1.6" />
            ))}
            {r.parentLanes.map((t, i) => (
              <line key={'e' + i} x1={x(r.lane)} y1={mid} x2={x(t)} y2={RH} stroke={col(t)} strokeWidth="1.6" />
            ))}
            <circle cx={x(r.lane)} cy={mid} r={r.isHead ? 5 : 4} fill={col(r.lane)} stroke={r.isHead ? 'var(--fg)' : 'none'} strokeWidth="1.5" />
          </svg>
          <span className="graph-msg">{r.message}</span>
          {r.refs.map(n => n.startsWith('tag: ')
            ? <span key={n} className="ref-pill tag" title={n}>{n.slice(5)}</span>
            : <span key={n} className={'ref-pill' + (r.isHead ? ' head' : '')}>{n}</span>)}
        </div>
      ))}
      {open && isRepo && graph.length === 0 && <div className="empty-note">No commits yet.</div>}
    </div>
  )
}

const letter = (r: StatusRow, staged: boolean) => {
  if (staged) return r.head === 0 ? 'A' : r.stage === 0 ? 'D' : 'M'
  if (r.head === 0 && r.stage === 0) return 'U'
  return r.workdir === 0 ? 'D' : 'M'
}

export function Scm(props: {
  isRepo: boolean; branch: string | null; rows: StatusRow[]
  /** a merge is in progress; `conflicts` are the files not yet resolved with git add */
  merging: boolean; conflicts: string[]
  open: boolean; setOpen: (o: boolean) => void; style?: React.CSSProperties
  onInit: () => void; onStage: (f: string[]) => void; onUnstage: (f: string[]) => void
  onDiscard: (f: string[]) => void; onCommit: (msg: string) => Promise<void>; onOpen: (rel: string) => void
}) {
  const { isRepo, branch, rows, merging, conflicts, open, setOpen, style, onInit, onStage, onUnstage, onDiscard, onCommit, onOpen } = props
  const [msg, setMsg] = useState('')
  const header = (count?: number) => (
    <div className="side-section scm-head" onClick={() => setOpen(!open)}>
      <ChevronIcon open={open} /><b>SOURCE CONTROL</b>
      {count ? <span className="badge">{count}</span> : null}
      <span className="spacer" />{branch && <span className="branch-pill">{branch}</span>}
    </div>
  )
  if (!isRepo) {
    return (
      <div className="pane pane-scm" style={style}>
        {header()}
        {open && (
          <div className="empty-note">
            The workspace is not a git repository.
            <button className="btn" onClick={onInit}>Initialize Repository</button>
          </div>
        )}
      </div>
    )
  }
  // staged: index differs from HEAD; changes: workdir differs from index
  // conflicted files get their own section until they're resolved
  const merge = rows.filter(r => conflicts.includes(r.file))
  const rest = rows.filter(r => !conflicts.includes(r.file))
  const staged = rest.filter(r => r.stage !== r.head && !(r.head === 1 && r.stage === 1) && !(r.head === 0 && r.stage === 0))
  const changes = rest.filter(r => (r.head === 0 && r.stage === 0) || r.workdir !== r.stage)
  const commit = async () => { if (msg.trim()) { await onCommit(msg.trim()); setMsg('') } }

  const List = ({ title, list, isStaged, isMerge = false }: { title: string; list: StatusRow[]; isStaged: boolean; isMerge?: boolean }) => (
    <>
      <div className="side-section">
        <b>{title}</b><span className="badge">{list.length}</span><span className="spacer" />
        <span className="actions">
          {isMerge
            ? <button title="Mark All Resolved (Stage)" onClick={() => onStage(list.map(r => r.file))}><PlusIcon /></button>
            : isStaged
            ? <button title="Unstage All" onClick={() => onUnstage(list.map(r => r.file))}><MinusIcon /></button>
            : <>
                <button title="Discard All" onClick={() => onDiscard(list.map(r => r.file))}><UndoIcon /></button>
                <button title="Stage All" onClick={() => onStage(list.map(r => r.file))}><PlusIcon /></button>
              </>}
        </span>
      </div>
      {list.map(r => {
        const l = isMerge ? 'C' : letter(r, isStaged)
        return (
          <div key={r.file} className="tree-row scm-row" onClick={() => onOpen(r.file)}>
            <FileGlyph name={r.file} />
            <span className="tree-name">{r.file.split('/').pop()}</span>
            <span className="scm-dir">{r.file.includes('/') ? r.file.replace(/\/[^/]*$/, '') : ''}</span>
            <span className="actions row-actions" onClick={e => e.stopPropagation()}>
              {isMerge
                ? <button title="Mark Resolved (Stage)" onClick={() => onStage([r.file])}><PlusIcon /></button>
                : isStaged
                ? <button title="Unstage" onClick={() => onUnstage([r.file])}><MinusIcon /></button>
                : <>
                    <button title="Discard Changes" onClick={() => onDiscard([r.file])}><UndoIcon /></button>
                    <button title="Stage" onClick={() => onStage([r.file])}><PlusIcon /></button>
                  </>}
            </span>
            <span className={'tree-mark g-' + l}>{l}</span>
          </div>
        )
      })}
    </>
  )

  return (
    <div className="pane pane-scm" style={style}>
      {header(rows.length)}
      {open && <>
      <div className="scm-input">
        <textarea
          placeholder={`Message (${MOD}+Enter to commit on "${branch ?? 'HEAD'}")`}
          value={msg} rows={2}
          onChange={e => setMsg(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); commit() } }}
        />
        <button className="btn full" disabled={!msg.trim() || (!staged.length && !merging) || merge.length > 0} onClick={commit}><CheckIcon /> Commit</button>
      </div>
      {merge.length > 0 && <List title="Merge Changes" list={merge} isStaged={false} isMerge />}
      {staged.length > 0 && <List title="Staged Changes" list={staged} isStaged />}
      <List title="Changes" list={changes} isStaged={false} />
      {!staged.length && !changes.length && <div className="empty-note">No changes detected.</div>}
      </>}
    </div>
  )
}
