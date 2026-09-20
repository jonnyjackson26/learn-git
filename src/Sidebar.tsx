import { useState } from 'react'
import { FsNode, ROOT } from './fs'
import { StatusRow } from './gitShell'
import {
  ChevronIcon, FileGlyph, NewFileIcon, NewFolderIcon, RefreshIcon, CheckIcon, PlusIcon, MinusIcon, UndoIcon,
} from './Icons'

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
  tree: FsNode[]; expanded: Set<string>; active: string | null; a: ExplorerActions; marks: GitMark
}) {
  const { tree, expanded, active, a, marks } = props
  const rootOpen = expanded.has(ROOT)
  return (
    <div className="sidebar-view" onContextMenu={e => a.contextMenu(e, null)}>
      <div className="side-title"><span>EXPLORER</span></div>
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

const letter = (r: StatusRow, staged: boolean) => {
  if (staged) return r.head === 0 ? 'A' : r.stage === 0 ? 'D' : 'M'
  if (r.head === 0 && r.stage === 0) return 'U'
  return r.workdir === 0 ? 'D' : 'M'
}

export function Scm(props: {
  isRepo: boolean; branch: string | null; rows: StatusRow[]
  onInit: () => void; onStage: (f: string[]) => void; onUnstage: (f: string[]) => void
  onDiscard: (f: string[]) => void; onCommit: (msg: string) => Promise<void>; onOpen: (rel: string) => void
}) {
  const { isRepo, branch, rows, onInit, onStage, onUnstage, onDiscard, onCommit, onOpen } = props
  const [msg, setMsg] = useState('')
  if (!isRepo) {
    return (
      <div className="sidebar-view">
        <div className="side-title"><span>SOURCE CONTROL</span></div>
        <div className="empty-note">
          The workspace is not a git repository.
          <button className="btn" onClick={onInit}>Initialize Repository</button>
        </div>
      </div>
    )
  }
  // staged: index differs from HEAD; changes: workdir differs from index
  const staged = rows.filter(r => r.stage !== r.head && !(r.head === 1 && r.stage === 1) && !(r.head === 0 && r.stage === 0))
  const changes = rows.filter(r => (r.head === 0 && r.stage === 0) || r.workdir !== r.stage)
  const commit = async () => { if (msg.trim()) { await onCommit(msg.trim()); setMsg('') } }

  const List = ({ title, list, isStaged }: { title: string; list: StatusRow[]; isStaged: boolean }) => (
    <>
      <div className="side-section">
        <b>{title}</b><span className="badge">{list.length}</span><span className="spacer" />
        <span className="actions">
          {isStaged
            ? <button title="Unstage All" onClick={() => onUnstage(list.map(r => r.file))}><MinusIcon /></button>
            : <>
                <button title="Discard All" onClick={() => onDiscard(list.map(r => r.file))}><UndoIcon /></button>
                <button title="Stage All" onClick={() => onStage(list.map(r => r.file))}><PlusIcon /></button>
              </>}
        </span>
      </div>
      {list.map(r => {
        const l = letter(r, isStaged)
        return (
          <div key={r.file} className="tree-row scm-row" onClick={() => onOpen(r.file)}>
            <FileGlyph name={r.file} />
            <span className="tree-name">{r.file.split('/').pop()}</span>
            <span className="scm-dir">{r.file.includes('/') ? r.file.replace(/\/[^/]*$/, '') : ''}</span>
            <span className="actions row-actions" onClick={e => e.stopPropagation()}>
              {isStaged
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
    <div className="sidebar-view">
      <div className="side-title"><span>SOURCE CONTROL</span><span className="branch-pill">{branch ?? 'no branch'}</span></div>
      <div className="scm-input">
        <textarea
          placeholder={`Message (Ctrl+Enter to commit on "${branch ?? 'HEAD'}")`}
          value={msg} rows={2}
          onChange={e => setMsg(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); commit() } }}
        />
        <button className="btn full" disabled={!msg.trim() || !staged.length} onClick={commit}><CheckIcon /> Commit</button>
      </div>
      {staged.length > 0 && <List title="Staged Changes" list={staged} isStaged />}
      <List title="Changes" list={changes} isStaged={false} />
      {!staged.length && !changes.length && <div className="empty-note">No changes detected.</div>}
    </div>
  )
}
