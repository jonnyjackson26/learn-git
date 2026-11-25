import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import {
  FsNode, ROOT, basename, copyRec, dirname, exists, initWorkspace, join, langOf, mkdirp, pfs, readTree, rmrf,
} from './fs'
import {
  StatusRow, commitAll, currentBranch, discardPaths, isRepo as checkRepo, mergeState, stagePaths, statusRows, unstagePaths,
} from './gitShell'
import git from 'isomorphic-git'
import { lfs } from './fs'
import { Theme, applyCssTheme, themes } from './themes'
import TerminalPanel from './TerminalPanel'
import { GraphRow, loadGraph } from './graph'
import { DEFINE_EVENT, Markdown, START_TOUR_EVENT } from './PageView'
import Tour from './Tour'
import { TourStep } from './content/tour'
import Definitions from './Definitions'
import { Term } from './content/definitions'
import helpText from './content/help.md?raw'
import Instructions from './Instructions'
import { levels, setupLevel, units } from './content/levels'
import { Snapshot, takeSnapshot } from './snapshot'
import { Explorer, GitMark, GraphPane, Scm } from './Sidebar'
import { ContextMenu, MenuEntry, Modal, QuickInput, QuickState } from './Overlays'
import { BranchIcon, PaletteIcon, UndoIcon, CloseIcon, DotIcon, FileGlyph, FilesIcon, GearIcon } from './Icons'

for (const t of themes) if (t.monacoDef) monaco.editor.defineTheme(t.monaco, t.monacoDef)

const rel = (p: string) => p.slice(ROOT.length + 1)
const findModel = (p: string) => monaco.editor.getModels().find(m => m.uri.path === p)

function loadTheme(): Theme {
  try { const id = localStorage.getItem('theme'); return themes.find(t => t.id === id) || themes[0] } catch { return themes[0] }
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [tree, setTree] = useState<FsNode[]>([])
  const [expanded, setExpanded] = useState<Set<string>>(new Set([ROOT]))
  const [tabs, setTabs] = useState<string[]>([])
  const [active, setActive] = useState<string | null>(null)
  /** which pinned page shows when no file tab is active */
  const [page, setPage] = useState<'instructions' | 'definitions'>('instructions')
  const [defFocus, setDefFocus] = useState<{ id: string; n: number } | null>(null)
  /** Definitions was opened from a term link in the lesson, so it offers a way back */
  const [fromLesson, setFromLesson] = useState(false)
  const [dirty, setDirty] = useState<Set<string>>(new Set())
  const [theme, setThemeState] = useState<Theme>(loadTheme)
  const [sidebar, setSidebar] = useState(true)
  const [sideW, setSideW] = useState(260)
  const [panelH, setPanelH] = useState(170)
  const [filesH, setFilesH] = useState(200)
  const [scmH, setScmH] = useState(260)
  const [scmOpen, setScmOpen] = useState(true)
  const [graphOpen, setGraphOpen] = useState(true)
  const [helpOpen, setHelpOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetting, setResetting] = useState(false)
  const sidebarRef = useRef<HTMLDivElement>(null)
  const [repo, setRepo] = useState(false)
  const [branch, setBranch] = useState<string | null>(null)
  const [rows, setRows] = useState<StatusRow[]>([])
  const [conflicts, setConflicts] = useState<string[]>([])
  const [merging, setMerging] = useState(false)
  const [graph, setGraph] = useState<GraphRow[]>([])
  const [quick, setQuick] = useState<QuickState | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuEntry[] } | null>(null)
  const [cursor, setCursor] = useState({ line: 1, col: 1 })
  const [clearSig, setClearSig] = useState(0)
  const [toast, setToast] = useState('')

  // ---- levels ----
  const [levelIdx, setLevelIdx] = useState(0)
  const [completed, setCompleted] = useState<Set<string>>(new Set())
  const [goalState, setGoalState] = useState<boolean[]>([])
  const [levelDone, setLevelDone] = useState(false)
  const levelIdxRef = useRef(0)
  const startRef = useRef<Snapshot | null>(null)
  const doneRef = useRef(false)
  const announced = useRef(false)
  const latchRef = useRef<boolean[]>((() => { try { return JSON.parse(localStorage.getItem('lg.latch') || '[]') } catch { return [] } })())
  const commandsRef = useRef<string[]>((() => { try { return JSON.parse(localStorage.getItem('lg.cmds') || '[]') } catch { return [] } })())

  const saved = useRef(new Map<string, string>())
  const initial = useRef(new Map<string, string>())
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor>()
  const tabsRef = useRef(tabs); tabsRef.current = tabs
  const dirtyRef = useRef(dirty); dirtyRef.current = dirty
  const fileInput = useRef<HTMLInputElement>(null)

  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000) }

  // ---------- IDE tour ----------
  const [touring, setTouring] = useState<{ steps?: TourStep[] } | null>(null)
  const tourRestore = useRef<(() => void) | null>(null)
  /** Open every sidebar section so the tour can show it, and remember how to put the layout back.
   *  With `steps`, spotlight just those stops (the Definitions tab's "Show me"). */
  const startTour = (steps?: TourStep[]) => {
    if (touring) return
    setHelpOpen(false); setMenu(null); setQuick(null)
    const prev = { sidebar, root: expanded.has(ROOT), scmOpen, graphOpen }
    tourRestore.current = () => {
      setSidebar(prev.sidebar); setScmOpen(prev.scmOpen); setGraphOpen(prev.graphOpen)
      if (!prev.root) setExpanded(s => { const n = new Set(s); n.delete(ROOT); return n })
    }
    setSidebar(true); setScmOpen(true); setGraphOpen(true); setExpanded(s => new Set(s).add(ROOT))
    setTouring({ steps })
  }
  const endTour = () => { setTouring(null); tourRestore.current?.(); tourRestore.current = null }
  useEffect(() => {
    const h = () => startTour()
    window.addEventListener(START_TOUR_EVENT, h)
    return () => window.removeEventListener(START_TOUR_EVENT, h)
  }) // re-bind every render so startTour sees fresh state

  // ---------- definitions ----------
  const showPage = (p: 'instructions' | 'definitions') => { setActive(null); setPage(p); if (p === 'instructions') setFromLesson(false) }
  useEffect(() => {
    const h = (e: Event) => {
      const id = (e as CustomEvent<string>).detail
      showPage('definitions'); setFromLesson(true)
      setDefFocus(f => ({ id, n: (f?.n ?? 0) + 1 }))
    }
    window.addEventListener(DEFINE_EVENT, h)
    return () => window.removeEventListener(DEFINE_EVENT, h)
  }, [])
  const showMe = (t: Term) => startTour([{ target: t.spotlight!, title: t.term, body: t.def.replace(/\*\*/g, '') }])

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t)
    applyCssTheme(t)
    monaco.editor.setTheme(t.monaco)
  }, [])
  useEffect(() => { applyCssTheme(theme); monaco.editor.setTheme(theme.monaco) }, []) // eslint-disable-line

  // ---------- levels: goal checking ----------
  const store = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* ignore */ } }

  /** Re-check the current level's goals against the workspace. */
  const evaluate = useCallback(async () => {
    const lvl = levels[levelIdxRef.current]
    const start = startRef.current
    if (!lvl || !start) return { done: false, states: [] as boolean[] }
    const now = await takeSnapshot()
    now.commands = commandsRef.current
    // a goal that has passed stays checked for the rest of the level
    const latch = latchRef.current
    let changed = false
    const states = lvl.goals.map((g, i) => {
      let ok = false
      try { ok = g.test(now, start) } catch { /* treat as unmet */ }
      if (ok && !latch[i]) { latch[i] = true; changed = true }
      return ok || !!latch[i]
    })
    if (changed) store('lg.latch', JSON.stringify(latch))
    const done = states.every(Boolean)
    doneRef.current = done
    setGoalState(states); setLevelDone(done)
    if (done) setCompleted(c => {
      if (c.has(lvl.id)) return c
      const n = new Set(c); n.add(lvl.id); store('lg.completed', JSON.stringify([...n])); return n
    })
    return { done, states }
  }, [])

  // ---------- refresh from disk ----------
  const refresh = useCallback(async () => {
    try { setTree(await readTree(ROOT)) } catch { /* ignore */ }
    const r = await checkRepo()
    setRepo(r)
    if (r) {
      try { setRows(await statusRows()) } catch { setRows([]) }
      setBranch(await currentBranch())
      const ms = await mergeState()
      setMerging(!!ms); setConflicts(ms?.conflicts ?? [])
      try { setGraph(await loadGraph()) } catch { setGraph([]) }
    } else { setRows([]); setBranch(null); setGraph([]); setConflicts([]); setMerging(false) }

    // sync open tabs with disk
    const gone: string[] = []
    for (const p of tabsRef.current) {
      if (!(await exists(p))) { gone.push(p); continue }
      if (dirtyRef.current.has(p)) continue
      const text = (await pfs.readFile(p, 'utf8')) as string
      if (text !== saved.current.get(p)) {
        saved.current.set(p, text)
        const m = findModel(p)
        if (m && m.getValue() !== text) m.setValue(text)
      }
    }
    if (gone.length) closeTabs(gone, true)
    await evaluate()
  }, []) // eslint-disable-line

  useEffect(() => {
    (async () => {
      await initWorkspace()
      let idx = -1
      try {
        const savedLevel = localStorage.getItem('lg.level'), start = localStorage.getItem('lg.start')
        const done = JSON.parse(localStorage.getItem('lg.completed') || '[]') as string[]
        if (savedLevel !== null && start && levels[+savedLevel]) {
          idx = +savedLevel; startRef.current = JSON.parse(start)
          levelIdxRef.current = idx; setLevelIdx(idx); setCompleted(new Set(done))
        }
      } catch { /* start fresh */ }
      if (idx < 0) await enterLevel(0, false)
      await refresh(); setReady(true)
    })()
  }, []) // eslint-disable-line

  const marks: GitMark = useMemo(() => {
    const m: GitMark = {}
    for (const r of rows) m[r.file] = r.head === 0 && r.stage === 0 ? 'U' : r.head === 0 ? 'A' : r.workdir === 0 ? 'D' : 'M'
    for (const f of conflicts) m[f] = 'C'
    return m
  }, [rows, conflicts])

  // ---------- tabs / files ----------
  const openFile = useCallback(async (p: string) => {
    if (!tabsRef.current.includes(p)) {
      let text = ''
      try { text = (await pfs.readFile(p, 'utf8')) as string } catch { say('Cannot open file'); return }
      saved.current.set(p, text); initial.current.set(p, text)
      setTabs(t => [...t, p])
    }
    setActive(p)
  }, [])

  const closeTabs = useCallback((paths: string[], force = false) => {
    if (!force) {
      const d = paths.filter(p => dirtyRef.current.has(p))
      if (d.length && !window.confirm(`Discard unsaved changes in ${d.map(basename).join(', ')}?`)) return
    }
    for (const p of paths) { findModel(p)?.dispose(); saved.current.delete(p); initial.current.delete(p) }
    setDirty(d => { const n = new Set(d); paths.forEach(p => n.delete(p)); return n })
    setTabs(t => {
      const idx = t.findIndex(p => paths.includes(p))
      const rest = t.filter(p => !paths.includes(p))
      setActive(a => (a && paths.includes(a) ? rest[Math.min(idx, rest.length - 1)] ?? null : a))
      return rest
    })
  }, [])

  /** Build a level's starting workspace and switch to its instructions. */
  const enterLevel = useCallback(async (i: number, clearTerm: boolean) => {
    const lvl = levels[i]; if (!lvl) return
    closeTabs(tabsRef.current, true)
    await setupLevel(lvl)
    await (pfs as any).flush?.()
    startRef.current = await takeSnapshot()
    levelIdxRef.current = i; announced.current = false; doneRef.current = false
    commandsRef.current = []; store('lg.cmds', '[]')
    latchRef.current = []; store('lg.latch', '[]')
    setLevelIdx(i); setGoalState(lvl.goals.map(() => false)); setLevelDone(false)
    store('lg.level', String(i)); store('lg.start', JSON.stringify(startRef.current))
    setActive(null); setPage('instructions'); setFromLesson(false)
    if (clearTerm) setClearSig(n => n + 1)
    await refresh()
  }, []) // eslint-disable-line

  const continueLevel = useCallback(async (): Promise<{ advanced: boolean; message?: string }> => {
    const i = levelIdxRef.current
    const { done, states } = await evaluate()
    if (!done) {
      const todo = levels[i].goals.filter((_, k) => !states[k]).map(g => '  ○ ' + g.label)
      return { advanced: false, message: '\x1b[33mNot quite yet. Still to do:\x1b[0m\n' + todo.join('\n') + '\n\x1b[2mStuck? Skip ahead any time from the level menu at the top.\x1b[0m' }
    }
    if (i >= levels.length - 1) return { advanced: false, message: '\x1b[32mYou finished every level!\x1b[0m' }
    await enterLevel(i + 1, false)
    return { advanced: true }
  }, [evaluate, enterLevel])

  const getHint = useCallback(() => {
    if (!doneRef.current || announced.current) return null
    announced.current = true
    return levelIdxRef.current >= levels.length - 1
      ? '✓ Level complete! That was the last one.'
      : '✓ Level complete! Type continue (or c) to go on.'
  }, [])

  const goToLevel = (i: number) => { enterLevel(i, true) }

  const saveFile = useCallback(async (p: string | null) => {
    if (!p) return
    const m = findModel(p); if (!m) return
    const text = m.getValue()
    await pfs.writeFile(p, text, 'utf8')
    saved.current.set(p, text)
    setDirty(d => { const n = new Set(d); n.delete(p); return n })
    refresh()
  }, [refresh])

  const saveAll = async () => { for (const p of [...dirtyRef.current]) await saveFile(p) }

  // ---------- explorer actions ----------
  const ask = (q: QuickState) => setQuick(q)
  const newFile = (dir: string) => {
    setExpanded(s => new Set(s).add(dir))
    ask({
      placeholder: 'File name (e.g. src/index.ts)', onSubmit: async name => {
        const p = join(dir, name.replace(/^\/+/, ''))
        if (await exists(p)) return say('A file or folder with that name already exists')
        await mkdirp(dirname(p)); await pfs.writeFile(p, '', 'utf8')
        await refresh(); openFile(p)
      },
    })
  }
  const newFolder = (dir: string) => {
    setExpanded(s => new Set(s).add(dir))
    ask({
      placeholder: 'Folder name', onSubmit: async name => {
        const p = join(dir, name.replace(/^\/+/, ''))
        if (await exists(p)) return say('A file or folder with that name already exists')
        await mkdirp(p); setExpanded(s => new Set(s).add(p)); refresh()
      },
    })
  }
  const rename = (node: FsNode) => ask({
    placeholder: 'New name', initial: node.name, onSubmit: async name => {
      const to = join(dirname(node.path), name)
      if (to === node.path) return
      if (await exists(to)) return say('Target already exists')
      const affected = tabsRef.current.filter(t => t === node.path || t.startsWith(node.path + '/'))
      closeTabs(affected, true)
      await copyRec(node.path, to); await rmrf(node.path)
      await refresh()
      if (!node.isDir) openFile(to)
    },
  })
  const del = (node: FsNode) => {
    if (!window.confirm(`Delete '${node.name}'${node.isDir ? ' and its contents' : ''}?`)) return
    closeTabs(tabsRef.current.filter(t => t === node.path || t.startsWith(node.path + '/')), true)
    rmrf(node.path).then(refresh)
  }

  const upload = async (files: FileList | null) => {
    if (!files) return
    for (const f of Array.from(files)) await pfs.writeFile(join(ROOT, f.name), new Uint8Array(await f.arrayBuffer()))
    refresh(); say(`Uploaded ${files.length} file(s)`)
  }

  const explorerMenu = (e: React.MouseEvent, node: FsNode | null) => {
    e.preventDefault(); e.stopPropagation()
    const dir = node ? (node.isDir ? node.path : dirname(node.path)) : ROOT
    const items: MenuEntry[] = [
      { label: 'New File...', run: () => newFile(dir) },
      { label: 'New Folder...', run: () => newFolder(dir) },
    ]
    if (node) items.push({ sep: true }, { label: 'Rename...', run: () => rename(node) }, { label: 'Delete', run: () => del(node) })
    setMenu({ x: e.clientX, y: e.clientY, items })
  }

  // ---------- git (SCM view) ----------
  const gitDo = (fn: () => Promise<unknown>) => async () => { try { await fn() } catch (e: any) { say(String(e?.message || e)) } await refresh() }
  const scmInit = gitDo(() => git.init({ fs: lfs, dir: ROOT, defaultBranch: 'main' }))

  // ---------- quick pick ----------
  const pickTheme = () => {
    const prev = theme
    setQuick({
      placeholder: 'Select Color Theme (Up/Down to preview)',
      activeLabel: theme.name,
      items: themes.map(t => ({ label: t.name, detail: t.type === 'dark' ? 'dark' : t.type === 'light' ? 'light' : 'high contrast', run: () => setTheme(t) })),
      onHighlight: it => { const t = themes.find(x => x.name === it?.label); if (t) { applyCssTheme(t); monaco.editor.setTheme(t.monaco) } },
      onCancel: () => setTheme(prev),
    })
  }
  useEffect(() => { try { localStorage.setItem('theme', theme.id) } catch { /* ignore */ } }, [theme])

  const commands = (): { label: string; detail?: string; run: () => void }[] => [
    { label: 'Preferences: Color Theme', run: pickTheme },
    { label: 'View: Toggle Sidebar', detail: 'Ctrl+B', run: () => setSidebar(s => !s) },
    { label: 'Help: Take IDE Tour', run: () => startTour() },
    { label: 'Level: Select Level...', run: () => setQuick({
      placeholder: 'Go to level',
      items: levels.map((l, i) => ({ label: i + '. ' + l.title, detail: `Unit ${l.unit + 1}: ${units[l.unit].title}` + (completed.has(l.id) ? ' ✓' : ''), run: () => goToLevel(i) })),
    }) },
    { label: 'File: New File...', run: () => newFile(ROOT) },
    { label: 'File: New Folder...', run: () => newFolder(ROOT) },
    { label: 'File: Save', detail: 'Ctrl+S', run: () => saveFile(active) },
    { label: 'File: Save All', run: saveAll },
    { label: 'File: Close Editor', detail: 'Ctrl+W', run: () => active && closeTabs([active]) },
    { label: 'File: Upload Files...', run: () => fileInput.current?.click() },
    { label: 'Terminal: Clear', run: () => setClearSig(n => n + 1) },
    { label: 'Git: Initialize Repository', run: scmInit },
    ...themes.map(t => ({ label: 'Theme: ' + t.name, run: () => setTheme(t) })),
  ]
  const palette = () => setQuick({ placeholder: 'Type a command', items: commands() })

  // ---------- keyboard ----------
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); e.shiftKey ? saveAll() : saveFile(active) }
      else if (mod && e.key.toLowerCase() === 'b') { e.preventDefault(); setSidebar(s => !s) }
      else if (mod && e.shiftKey && e.key.toLowerCase() === 'p' || e.key === 'F1') { e.preventDefault(); palette() }
      else if (mod && e.altKey && e.key.toLowerCase() === 'w') { e.preventDefault(); active && closeTabs([active]) }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }) // re-bind every render so handlers see fresh state

  // ---------- resizing ----------
  const drag = (kind: 'side' | 'panel') => (e: React.MouseEvent) => {
    e.preventDefault()
    const move = (ev: MouseEvent) => {
      if (kind === 'side') setSideW(Math.max(160, Math.min(600, ev.clientX - 48)))
      else setPanelH(Math.max(80, Math.min(window.innerHeight - 200, window.innerHeight - 22 - ev.clientY)))
    }
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); document.body.classList.remove('dragging') }
    document.body.classList.add('dragging')
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up)
  }

  const dragPane = (which: 'files' | 'scm') => (e: React.MouseEvent) => {
    e.preventDefault()
    const startY = e.clientY
    const start = which === 'files' ? filesH : scmH
    const total = sidebarRef.current?.clientHeight ?? 600
    const move = (ev: MouseEvent) => {
      const h = Math.max(48, Math.min(total - 120, start + ev.clientY - startY))
      which === 'files' ? setFilesH(h) : setScmH(h)
    }
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); document.body.classList.remove('dragging-row') }
    document.body.classList.add('dragging-row')
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up)
  }

  const resetAll = async () => {
    setConfirmReset(false); setResetting(true)
    try {
      for (const n of await pfs.readdir(ROOT)) await rmrf(join(ROOT, n))
      await (pfs as any).flush?.()
      for (const k of Object.keys(localStorage)) if (k !== 'theme') localStorage.removeItem(k)
      sessionStorage.clear()
    } catch { /* reload anyway */ }
    location.reload()
  }

  // ---------- menu bar ----------
  const openMenu = (e: React.MouseEvent, items: MenuEntry[]) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    setMenu({ x: r.left, y: r.bottom, items })
  }
  const menus: Record<string, MenuEntry[]> = {
    File: [
      { label: 'New File...', run: () => newFile(ROOT) },
      { label: 'New Folder...', run: () => newFolder(ROOT) },
      { sep: true },
      { label: 'Save', shortcut: 'Ctrl+S', run: () => saveFile(active), disabled: !active },
      { label: 'Save All', shortcut: 'Ctrl+Shift+S', run: saveAll },
      { sep: true },
      { label: 'Upload Files...', run: () => fileInput.current?.click() },
      { label: 'Close Editor', shortcut: 'Ctrl+Alt+W', run: () => active && closeTabs([active]), disabled: !active },
    ],
    View: [
      { label: 'Command Palette...', shortcut: 'Ctrl+Shift+P', run: palette },
      { sep: true },
      { label: 'Toggle Sidebar', shortcut: 'Ctrl+B', run: () => setSidebar(s => !s) },
      { sep: true },
      { label: 'Color Theme...', run: pickTheme },
      { sep: true },
      { label: 'Take IDE Tour', run: () => startTour() },
    ],
    Terminal: [
      { label: 'Clear Terminal', run: () => setClearSig(n => n + 1) },
    ],
  }

  const changeCount = rows.length
  const activeDirty = active ? dirty.has(active) : false

  if (!ready) return <div className="loading">Loading workspace…</div>

  return (
    <div className="workbench">
      <div className="titlebar">
        <div className="menubar">
          {Object.keys(menus).map(k => <span key={k} className="menubtn" onClick={e => openMenu(e, menus[k])}>{k}</span>)}
        </div>
        <div className="title-center">
          <span className="title-app">Learn Git</span>
          <button className="level-btn" title="Choose a level"
            onClick={e => {
              const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
              setMenu({
                x: r.left, y: r.bottom,
                items: units.flatMap((u, ui) => [
                  ...(ui ? [{ sep: true }] : []),
                  { header: true, label: `Unit ${ui + 1} · ${u.title}` },
                  ...levels.map((l, i) => ({ l, i })).filter(({ l }) => l.unit === ui).map(({ l, i }) => ({
                    label: (i === levelIdx ? '▶' : completed.has(l.id) ? '✓' : '○') + '  ' + i + '. ' + l.title,
                    current: i === levelIdx,
                    run: () => goToLevel(i),
                  })),
                ]),
              })
            }}>
            Unit {(levels[levelIdx]?.unit ?? 0) + 1} · Level {levelIdx}: {levels[levelIdx]?.title} ▾
          </button>
        </div>
        <div className="menubar-right">
          <button className="tb-btn" title="Reset everything" onClick={() => setConfirmReset(true)}><UndoIcon /> Reset</button>
          <button className="tb-btn" title="Help" onClick={() => setHelpOpen(true)}><span className="help-mark">?</span> Help</button>
        </div>
      </div>

      <div className="main">
        <div className="activitybar">
          <div className="ab-top">
            <button className={'ab' + (sidebar ? ' on' : '')} title="Files & Source Control (Ctrl+B)" onClick={() => setSidebar(s => !s)}>
              <FilesIcon />{changeCount > 0 && <span className="ab-badge">{changeCount}</span>}
            </button>
          </div>
          <div className="ab-bottom">
            <button className="ab" title="Manage (Color Theme)" onClick={pickTheme}><GearIcon /></button>
          </div>
        </div>

        {sidebar && (
          <>
            <div className="sidebar" ref={sidebarRef} style={{ width: sideW }}>
              <Explorer tree={tree} expanded={expanded} active={active} marks={marks}
                style={expanded.has(ROOT) ? { height: filesH } : { height: 'auto' }}
                a={{
                  open: openFile, refresh, newFile, newFolder, contextMenu: explorerMenu,
                  toggle: p => setExpanded(s => { const n = new Set(s); n.has(p) ? n.delete(p) : n.add(p); return n }),
                }} />
              <div className="sash-row" onMouseDown={dragPane('files')} />
              <Scm isRepo={repo} branch={branch} rows={rows} merging={merging} conflicts={conflicts} open={scmOpen} setOpen={setScmOpen}
                style={!scmOpen ? { height: 'auto' } : repo && graphOpen ? { height: scmH } : { flex: '1 1 0' }}
                onInit={scmInit}
                onStage={f => gitDo(() => stagePaths(f))()} onUnstage={f => gitDo(() => unstagePaths(f))()}
                onDiscard={f => { if (window.confirm(`Discard changes to ${f.length} file(s)? This cannot be undone.`)) gitDo(() => discardPaths(f))() }}
                onCommit={async m => { try { await commitAll(m) } catch (e: any) { say(String(e?.message || e)) } await refresh() }}
                onOpen={r => openFile(join(ROOT, r))} />
              {repo && <>
                <div className="sash-row" onMouseDown={dragPane('scm')} />
                <GraphPane graph={graph} open={graphOpen} setOpen={setGraphOpen} style={graphOpen ? undefined : { flex: 'none', height: 'auto' }} />
              </>}
            </div>
            <div className="sash v" onMouseDown={drag('side')} />
          </>
        )}

        <div className="editor-col">
          <div className="tabs">
            <div className={'tab pinned' + (active === null && page === 'instructions' ? ' active' : '')} onClick={() => showPage('instructions')} title="Level instructions">
              <span>Instructions</span>
              {levelDone && <span className="tab-done">✓</span>}
            </div>
            <div className={'tab pinned defs-tab' + (active === null && page === 'definitions' ? ' active' : '')} onClick={() => showPage('definitions')} title="Definitions of git and IDE terms">
              <span>Definitions</span>
            </div>
            {tabs.map(p => (
              <div key={p} className={'tab' + (p === active ? ' active' : '')} onClick={() => setActive(p)}
                onAuxClick={e => { if (e.button === 1) closeTabs([p]) }} title={rel(p)}>
                <FileGlyph name={basename(p)} />
                <span className={marks[rel(p)] ? 'g-' + marks[rel(p)] : ''}>{basename(p)}</span>
                <span className="tab-close" onClick={e => { e.stopPropagation(); closeTabs([p]) }}>
                  {dirty.has(p) ? <DotIcon /> : <CloseIcon />}
                </span>
              </div>
            ))}
          </div>
          <div className="crumbs">{active ? rel(active).split('/').join(' › ') : ''}</div>

          <div className="editor-area">
            {/* both pinned pages stay mounted (just hidden) so each keeps its scroll position */}
            <div className={'page-host' + (!active && page === 'instructions' ? '' : ' hidden')}>
              <Instructions level={levels[levelIdx]} index={levelIdx} total={levels.length}
                goalState={goalState} done={levelDone} onContinue={() => { continueLevel().then(r => { if (r.advanced) setClearSig(n => n + 1) }) }} />
            </div>
            <div className={'page-host' + (!active && page === 'definitions' ? '' : ' hidden')}>
              <Definitions focus={defFocus} onShowMe={showMe} onBack={fromLesson ? () => showPage('instructions') : undefined} />
            </div>
            {active && (
              <Editor
                path={active}
                language={langOf(active)}
                defaultValue={saved.current.get(active) ?? initial.current.get(active) ?? ''}
                // keep the model (and its unsaved edits) alive when switching to the Instructions tab;
                // closeTabs disposes models explicitly
                keepCurrentModel
                theme={theme.monaco}
                onMount={ed => {
                  editorRef.current = ed
                  ed.onDidChangeCursorPosition(e => setCursor({ line: e.position.lineNumber, col: e.position.column }))
                  ed.focus()
                }}
                onChange={v => {
                  const p = editorRef.current?.getModel()?.uri.path
                  if (!p) return
                  const isDirty = v !== saved.current.get(p)
                  setDirty(d => { if (d.has(p) === isDirty) return d; const n = new Set(d); isDirty ? n.add(p) : n.delete(p); return n })
                }}
                options={{ fontSize: 14, fontFamily: 'Consolas, "Courier New", monospace', minimap: { enabled: true }, automaticLayout: true, smoothScrolling: true, cursorSmoothCaretAnimation: 'on', scrollBeyondLastLine: false, renderWhitespace: 'selection', bracketPairColorization: { enabled: true } }}
              />
            )}
          </div>

          <div className="panel" style={{ height: panelH }}>
            <div className="sash h" onMouseDown={drag('panel')} />
            <div className="panel-tabs">
              <span className="panel-tab on">TERMINAL</span>
              <span className="spacer" />
              <button title="Clear" onClick={() => setClearSig(n => n + 1)}>⌫</button>
            </div>
            <TerminalPanel theme={theme} visible height={panelH} onFsChange={refresh} clearSignal={clearSig} onContinue={continueLevel} getHint={getHint}
              onCommand={line => { commandsRef.current = [...commandsRef.current, line]; store('lg.cmds', JSON.stringify(commandsRef.current)) }} />
          </div>
        </div>
      </div>

      <div className="statusbar">
        <div className="sb-left">
          <span className="sb-item" onClick={() => setSidebar(true)}><BranchIcon /> {repo ? branch ?? 'detached HEAD' : 'no repo'}</span>
          {repo && <span className="sb-item">{changeCount} change{changeCount === 1 ? '' : 's'}</span>}
          {toast && <span className="sb-item toast">{toast}</span>}
        </div>
        <div className="sb-right">
          {active && <span className="sb-item">Ln {cursor.line}, Col {cursor.col}</span>}
          {active && <span className="sb-item">{langOf(active)}</span>}
          {activeDirty && <span className="sb-item">● unsaved</span>}
          <button className="sb-item" title="Change color theme" onClick={pickTheme}><PaletteIcon /> {theme.name}</button>
        </div>
      </div>

      {helpOpen && (
        <Modal title="About Learn Git" onClose={() => setHelpOpen(false)}
          footer={<>
            <button className="btn secondary" onClick={() => startTour()}>Take the IDE tour</button>
            <button className="btn" onClick={() => setHelpOpen(false)}>Got it</button>
          </>}>
          <Markdown body={helpText} />
        </Modal>
      )}
      {confirmReset && (
        <Modal title="Reset everything?" onClose={() => setConfirmReset(false)}
          footer={<>
            <button className="btn secondary" onClick={() => setConfirmReset(false)}>Cancel</button>
            <button className="btn danger" onClick={resetAll}>Reset everything</button>
          </>}>
          <p className="confirm-text">This permanently deletes <b>all files, git history and progress</b> and returns you to the very start. This cannot be undone.</p>
        </Modal>
      )}
      {resetting && <div className="modal-backdrop"><div className="modal"><div className="modal-body"><p className="confirm-text">Resetting…</p></div></div></div>}
      {quick && <QuickInput q={quick} close={cancelled => { if (cancelled) quick.onCancel?.(); setQuick(null) }} />}
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} close={() => setMenu(null)} />}
      {touring && <Tour onClose={endTour} steps={touring.steps}
        onEmpty={touring.steps ? () => say(`${touring.steps![0].title} isn't on screen yet. It appears once you create a repository.`) : undefined} />}
      <input ref={fileInput} type="file" multiple hidden onChange={e => { upload(e.target.files); e.target.value = '' }} />
    </div>
  )
}
