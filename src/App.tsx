import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import {
  FsNode, ROOT, WsCopy, basename, captureWs, copyRec, dirname, exists, initWorkspace, join, langOf, mkdirp, pfs, readTree,
  restoreWs, rmrf, sameWs,
} from './fs'
import { Entry, History } from './history'
import {
  StatusRow, commitAll, currentBranch, discardPaths, isRepo as checkRepo, mergeState, stagePaths, statusRows, unstagePaths,
} from './gitShell'
import git from 'isomorphic-git'
import { lfs } from './fs'
import { Theme, applyCssTheme, themes } from './themes'
import TerminalPanel from './TerminalPanel'
import { GraphRow, loadGraph } from './graph'
import { DEFINE_EVENT, Markdown, SHOW_ME_EVENT, START_TOUR_EVENT } from './PageView'
import Tour from './Tour'
import { TourStep } from './content/tour'
import Definitions from './Definitions'
import { Term, terms } from './content/definitions'
import helpText from './content/help.md?raw'
import Instructions from './Instructions'
import { Hint, levels, runGoalEvent, setupLevel, units } from './content/levels'
import { Snapshot, addCommands, takeSnapshot } from './snapshot'
import { Explorer, GitMark, GraphPane, Scm } from './Sidebar'
import { ContextMenu, MenuEntry, Modal, QuickInput, QuickState } from './Overlays'
import { BranchIcon, PaletteIcon, RedoIcon, UndoIcon, CloseIcon, DotIcon, FileGlyph, FilesIcon, GearIcon, GitHubIcon } from './Icons'
import { ALT, MOD } from './platform'

for (const t of themes) if (t.monacoDef) monaco.editor.defineTheme(t.monaco, t.monacoDef)

const rel = (p: string) => p.slice(ROOT.length + 1)
const findModel = (p: string) => monaco.editor.getModels().find(m => m.uri.path === p)

/** Layout state that undo/redo can put back. */
interface Ui {
  sidebar: boolean; sideW: number; panelH: number; filesH: number; scmH: number
  scmOpen: boolean; graphOpen: boolean; expanded: Set<string>; theme: Theme
}
type PageId = 'instructions' | 'definitions'
/** Which editor tabs are open and which one shows. */
interface View { tabs: string[]; active: string | null; page: PageId }
const sameView = (a: View, b: View) => a.active === b.active && a.page === b.page && a.tabs.join('\n') === b.tabs.join('\n')
const viewName = (v: View) => (v.active ? basename(v.active) : v.page === 'instructions' ? 'Instructions' : 'Definitions')
/** Workspace state for git/file undo: every file (with .git) plus which goals had latched. */
interface WsState { files: WsCopy; latch: boolean[]; latchedAt: Record<number, number>; fired: Record<number, number>; completed: boolean }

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
  /** Definitions was opened from a lesson term's popover, so it offers a way back */
  const [fromLesson, setFromLesson] = useState(false)
  const [dirty, setDirty] = useState<Set<string>>(new Set())
  const [theme, setThemeState] = useState<Theme>(loadTheme)
  const [sidebar, setSidebar] = useState(true)
  const [sideW, setSideW] = useState(260)
  const [panelH, setPanelH] = useState(170)
  /** height to go back to when the maximized terminal is restored */
  const restoreH = useRef(170)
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
  const curLevel = () => levels[levelIdxRef.current]
  const startRef = useRef<Snapshot | null>(null)
  const doneRef = useRef(false)
  const announced = useRef(false)
  const latchRef = useRef<boolean[]>((() => { try { return JSON.parse(localStorage.getItem('lg.latch') || '[]') } catch { return [] } })())
  const commandsRef = useRef<string[]>((() => { try { return JSON.parse(localStorage.getItem('lg.cmds') || '[]') } catch { return [] } })())
  /** goal index -> command count when its onPass event ran (see Snapshot.fired) */
  const firedRef = useRef<Record<number, number>>((() => { try { return JSON.parse(localStorage.getItem('lg.fired') || '{}') } catch { return {} } })())
  /** goal index -> command count when it passed (review steps' commands count from the previous step's) */
  const latchedAtRef = useRef<Record<number, number>>((() => { try { return JSON.parse(localStorage.getItem('lg.latchedAt') || '{}') } catch { return {} } })())
  /** indexes into commandsRef of git commands that failed */
  const failedRef = useRef<number[]>((() => { try { return JSON.parse(localStorage.getItem('lg.failed') || '[]') } catch { return [] } })())
  /** the goal event running right now, if any */
  const eventRunRef = useRef<Promise<void> | null>(null)
  /** bumped on every level entry, so work started in one level never lands in the next */
  const levelRunRef = useRef(0)
  /** an event's message, printed in the terminal after the command that caused it */
  const eventMsgRef = useRef<string | null>(null)
  const refreshRef = useRef<() => Promise<void>>(async () => {})

  const saved = useRef(new Map<string, string>())
  const initial = useRef(new Map<string, string>())
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor>()
  const tabsRef = useRef(tabs); tabsRef.current = tabs
  const dirtyRef = useRef(dirty); dirtyRef.current = dirty
  const fileInput = useRef<HTMLInputElement>(null)

  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000) }

  // ---------- undo / redo ----------
  // One shared timeline (src/history.ts). Layout changes store before/after values, tab changes
  // store before/after views, and git/file changes store a full copy of the workspace before and
  // after. History is per level: enterLevel clears it.
  const hist = useRef(new History()).current
  const [, setHistVer] = useState(0)
  useEffect(() => hist.subscribe(() => setHistVer(v => v + 1)), [hist])

  const uiRef = useRef<Ui>(null!)
  uiRef.current = { sidebar, sideW, panelH, filesH, scmH, scmOpen, graphOpen, expanded, theme }
  const applyUi = (p: Partial<Ui>) => {
    const set: { [K in keyof Ui]: (v: Ui[K]) => void } = {
      sidebar: setSidebar, sideW: setSideW, panelH: setPanelH, filesH: setFilesH, scmH: setScmH,
      scmOpen: setScmOpen, graphOpen: setGraphOpen, expanded: setExpanded, theme: setTheme,
    }
    for (const k of Object.keys(p) as (keyof Ui)[]) (set[k] as (v: unknown) => void)(p[k])
    uiRef.current = { ...uiRef.current, ...p }
  }
  /** Record a layout change that has already been applied. */
  const recordUi = (label: string, before: Partial<Ui>, after: Partial<Ui>) => {
    uiRef.current = { ...uiRef.current, ...after }
    hist.push({ label, undo: () => applyUi(before), redo: () => applyUi(after) })
  }
  /** Apply a layout change as one undo step. */
  const changeUi = (label: string, after: Partial<Ui>) => {
    const keys = Object.keys(after) as (keyof Ui)[]
    const before: Partial<Ui> = {}
    for (const k of keys) (before as Record<string, unknown>)[k] = uiRef.current[k]
    if (keys.every(k => before[k] === after[k])) return
    applyUi(after)
    recordUi(label, before, after)
  }
  const toggleSidebar = () => changeUi(uiRef.current.sidebar ? 'Hide sidebar' : 'Show sidebar', { sidebar: !uiRef.current.sidebar })
  const toggleFolder = (p: string) => {
    const n = new Set(uiRef.current.expanded), was = n.has(p)
    was ? n.delete(p) : n.add(p)
    changeUi(`${was ? 'Collapse' : 'Expand'} ${p === ROOT ? 'Explorer' : basename(p)}`, { expanded: n })
  }

  // tabs
  const activeRef = useRef(active); activeRef.current = active
  const pageRef = useRef(page); pageRef.current = page
  /** unsaved text of tabs closed by the user or by undo, so undo/redo can reopen them as they were */
  const closedBuffers = useRef(new Map<string, string>())
  const viewNow = (): View => ({ tabs: tabsRef.current, active: activeRef.current, page: pageRef.current })
  const applyView = async (v: View) => {
    const cur = tabsRef.current
    const nowDirty = new Set(dirtyRef.current)
    for (const p of cur.filter(p => !v.tabs.includes(p))) {
      const m = findModel(p)
      if (m && nowDirty.has(p)) closedBuffers.current.set(p, m.getValue())
      m?.dispose(); saved.current.delete(p); initial.current.delete(p); nowDirty.delete(p)
    }
    const next: string[] = []
    for (const p of v.tabs) {
      if (cur.includes(p)) { next.push(p); continue }
      let text: string
      try { text = (await pfs.readFile(p, 'utf8')) as string } catch { continue } // file is gone
      saved.current.set(p, text); initial.current.set(p, text)
      const buf = closedBuffers.current.get(p)
      if (buf !== undefined) {
        closedBuffers.current.delete(p)
        findModel(p)?.dispose()
        monaco.editor.createModel(buf, langOf(p), monaco.Uri.parse(p))
        if (buf !== text) nowDirty.add(p)
      }
      next.push(p)
    }
    const act = v.active && next.includes(v.active) ? v.active : null
    tabsRef.current = next; dirtyRef.current = nowDirty; activeRef.current = act; pageRef.current = v.page
    setTabs(next); setDirty(nowDirty); setActive(act); setPage(v.page)
  }
  /** Record a tab change. `nav` (just switching) steps merge, so clicking around costs one undo. */
  const recordView = (label: string, before: View, after: View, nav = false) => {
    if (sameView(before, after)) return
    const e: Entry & { nav: boolean; after: View } = {
      label, nav, after,
      undo: () => applyView(before),
      redo: () => applyView(e.after),
      merge: next => {
        const n = next as typeof e
        if (!e.nav || !n.nav) return false
        e.after = n.after; e.label = n.label; return true
      },
      isNoop: () => sameView(before, e.after),
    }
    hist.push(e)
  }
  const switchView = (to: Partial<View>) => {
    const before = viewNow(), after = { ...before, ...to }
    activeRef.current = after.active; pageRef.current = after.page
    setActive(after.active); setPage(after.page)
    if (to.page === 'instructions') setFromLesson(false)
    recordView(`Switch to ${viewName(after)}`, before, after, true)
  }

  // git / files
  const termApi = useRef<{ clear: () => void } | null>(null)
  const completedRef = useRef(completed); completedRef.current = completed
  const applyWs = async (s: WsState) => {
    const changed = new Set(await restoreWs(s.files))
    latchRef.current = [...s.latch]; store('lg.latch', JSON.stringify(latchRef.current))
    // undoing past a goal event also forgets the event, so redoing the step runs it again
    latchedAtRef.current = s.latchedAt; store('lg.latchedAt', JSON.stringify(s.latchedAt))
    firedRef.current = s.fired; store('lg.fired', JSON.stringify(s.fired))
    // an open file that the restore changed reloads from disk, dropping unsaved edits
    const d = new Set(dirtyRef.current)
    for (const p of tabsRef.current) {
      if (!changed.has(p) || !d.has(p)) continue
      d.delete(p)
      try {
        const text = (await pfs.readFile(p, 'utf8')) as string
        saved.current.set(p, text); findModel(p)?.setValue(text)
      } catch { /* deleted; refresh closes the tab */ }
    }
    dirtyRef.current = d; setDirty(d)
    await refresh()
    if (!doneRef.current) {
      announced.current = false
      const id = levels[levelIdxRef.current]?.id
      if (!s.completed && id) setCompleted(c => {
        if (!c.has(id)) return c
        const n = new Set(c); n.delete(id); store('lg.completed', JSON.stringify([...n])); return n
      })
    }
  }
  /** Run a git/file action as one undo step (recorded only if the workspace actually changed). */
  const trackWs = (label: string, fn: () => Promise<unknown>) => hist.run(async () => {
    const id = levels[levelIdxRef.current]?.id
    const progress = () => ({ latch: [...latchRef.current], latchedAt: latchedAtRef.current, fired: firedRef.current })
    const before: WsState = { files: await captureWs(), ...progress(), completed: !!id && completedRef.current.has(id) }
    try { await fn() } catch (e: any) { say(String(e?.message || e)) }
    const files = await captureWs()
    if (sameWs(before.files, files)) return
    const after: WsState = { files, ...progress(), completed: true }
    hist.push({ label, undo: () => applyWs(before), redo: () => applyWs(after) })
  })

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
  const showPage = (p: PageId) => switchView({ active: null, page: p })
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
  // clicking an IDE term in a lesson spotlights it in place
  useEffect(() => {
    const h = (e: Event) => {
      const t = terms.find(x => x.id === (e as CustomEvent<string>).detail)
      if (t?.spotlight) showMe(t)
    }
    window.addEventListener(SHOW_ME_EVENT, h)
    return () => window.removeEventListener(SHOW_ME_EVENT, h)
  }) // re-bind every render so startTour sees fresh state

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
    const lvl = curLevel()
    const start = startRef.current
    if (!lvl || !start) return { done: false, states: [] as boolean[] }
    // Checks can overlap (one command can trigger two). While an event is changing the workspace, wait for it,
    // so no check ever sees it half done (and the terminal can print its message right after the command).
    if (eventRunRef.current) await eventRunRef.current
    const run = levelRunRef.current
    // read the event record before the files: an event that finishes mid-snapshot then counts next time
    const fired = firedRef.current
    const now = await takeSnapshot()
    await addCommands(now, commandsRef.current, failedRef.current)
    now.fired = fired
    if (run !== levelRunRef.current) return { done: false, states: [] as boolean[] } // the level changed meanwhile
    // A goal that has passed stays checked for the rest of the level. In a review, steps count in order:
    // a step can only pass once every step before it has, and its commands count from that moment on.
    const latch = latchRef.current
    let changed = false
    const states: boolean[] = []
    lvl.goals.forEach((g, i) => {
      const earlierDone = !lvl.review || states.every(Boolean)
      now.since = lvl.review && i > 0 ? latchedAtRef.current[i - 1] ?? 0 : 0
      let ok = false
      try { ok = earlierDone && g.test(now, start) } catch { /* treat as unmet */ }
      if (ok && !latch[i]) { latch[i] = true; latchedAtRef.current = { ...latchedAtRef.current, [i]: commandsRef.current.length }; changed = true }
      states.push(ok || !!latch[i])
    })
    if (changed) { store('lg.latch', JSON.stringify(latch)); store('lg.latchedAt', JSON.stringify(latchedAtRef.current)) }
    // a goal's onPass event runs once, the first time it passes (e.g. a teammate edits a file)
    const fire = lvl.goals.map((_, i) => i).filter(i => states[i] && lvl.goals[i].onPass && fired[i] === undefined && firedRef.current[i] === undefined)
    if (fire.length && !eventRunRef.current) {
      eventRunRef.current = (async () => {
        for (const i of fire) {
          const at = commandsRef.current.length
          let msg: string | void = undefined
          try { msg = await runGoalEvent(lvl.goals[i]) } catch (e) { console.warn('goal event failed', e) }
          await (pfs as any).flush?.()
          if (run !== levelRunRef.current) return // the student left the level while it ran
          firedRef.current = { ...firedRef.current, [i]: at }
          store('lg.fired', JSON.stringify(firedRef.current))
          if (msg) { eventMsgRef.current = msg; say(msg) }
        }
      })()
      try { await eventRunRef.current } finally { eventRunRef.current = null }
      setTimeout(() => refreshRef.current(), 0) // show the event's changes and re-check
    } else if (eventRunRef.current) {
      // an overlapping check is running the event: wait, so the terminal can print its message right after the command
      await eventRunRef.current
    }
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
  refreshRef.current = refresh

  useEffect(() => {
    (async () => {
      await initWorkspace()
      let idx = -1
      try {
        const savedId = localStorage.getItem('lg.levelId'), start = localStorage.getItem('lg.start')
        const done = JSON.parse(localStorage.getItem('lg.completed') || '[]') as string[]
        const savedIdx = levels.findIndex(l => l.id === savedId)
        if (savedIdx >= 0 && start) {
          idx = savedIdx; startRef.current = JSON.parse(start)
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
      try { text = (await pfs.readFile(p, 'utf8')) as string } catch { say('Cannot open file'); return false }
      saved.current.set(p, text); initial.current.set(p, text)
      closedBuffers.current.delete(p)
      setTabs(t => [...t, p])
    }
    setActive(p)
    return true
  }, [])

  /** Open (or switch to) a file tab as an undo step. */
  const userOpen = async (p: string) => {
    const before = viewNow(), had = before.tabs.includes(p)
    if (!(await openFile(p))) return
    recordView(had ? `Switch to ${basename(p)}` : `Open ${basename(p)}`, before,
      { tabs: had ? before.tabs : [...before.tabs, p], active: p, page: before.page }, had)
  }
  /** Close file tabs as an undo step; undo reopens them with any unsaved edits. */
  const userClose = (paths: string[]) => {
    const d = paths.filter(p => dirtyRef.current.has(p))
    if (d.length && !window.confirm(`Discard unsaved changes in ${d.map(basename).join(', ')}?`)) return
    for (const p of d) { const m = findModel(p); if (m) closedBuffers.current.set(p, m.getValue()) }
    const before = viewNow()
    const rest = before.tabs.filter(p => !paths.includes(p))
    const idx = before.tabs.findIndex(p => paths.includes(p))
    const act = before.active && paths.includes(before.active) ? rest[Math.min(idx, rest.length - 1)] ?? null : before.active
    closeTabs(paths, true)
    recordView(`Close ${paths.map(basename).join(', ')}`, before, { tabs: rest, active: act, page: before.page })
  }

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
    levelRunRef.current++ // anything still running for the old level stops writing
    hist.clear(); closedBuffers.current.clear() // undo history is per level
    closeTabs(tabsRef.current, true)
    await setupLevel(lvl)
    await (pfs as any).flush?.()
    startRef.current = await takeSnapshot()
    levelIdxRef.current = i; announced.current = false; doneRef.current = false
    commandsRef.current = []; store('lg.cmds', '[]')
    latchRef.current = []; store('lg.latch', '[]')
    latchedAtRef.current = {}; store('lg.latchedAt', '{}')
    failedRef.current = []; store('lg.failed', '[]')
    firedRef.current = {}; store('lg.fired', '{}'); eventMsgRef.current = null
    setLevelIdx(i); setGoalState(lvl.goals.map(() => false)); setLevelDone(false)
    store('lg.levelId', lvl.id); store('lg.start', JSON.stringify(startRef.current))
    setActive(null); setPage('instructions'); setFromLesson(false)
    if (clearTerm) setClearSig(n => n + 1)
    await refresh()
  }, []) // eslint-disable-line

  const continueLevel = useCallback(async (): Promise<{ advanced: boolean; message?: string }> => {
    const i = levelIdxRef.current
    const { done, states } = await evaluate()
    if (!done) {
      const lvl = curLevel()!
      const todo = lvl.goals.map((g, k) => states[k] ? null : '  ○ ' + (lvl.review ? `${k + 1}. ` : '') + g.label).filter(Boolean)
      return { advanced: false, message: '\x1b[33mNot quite yet. Still to do:\x1b[0m\n' + todo.join('\n') + '\n\x1b[2m' + (lvl.review ? 'Stuck? Use the Hint button in the Instructions tab.' : 'Stuck? Skip ahead any time from the level menu at the top.') + '\x1b[0m' }
    }
    if (i >= levels.length - 1) return { advanced: false, message: '\x1b[32mYou finished every level!\x1b[0m' }
    await enterLevel(i + 1, false)
    return { advanced: true }
  }, [evaluate, enterLevel])

  const getHint = useCallback(() => {
    const event = eventMsgRef.current
    if (event) { eventMsgRef.current = null; return `\x1b[33m⚠ ${event}` }
    if (!doneRef.current || announced.current) return null
    announced.current = true
    return levelIdxRef.current >= levels.length - 1
      ? '✓ Level complete! That was the last one.'
      : '✓ Level complete! Type continue (or c) to go on.'
  }, [])

  const goToLevel = (i: number) => { enterLevel(i, true) }

  /** The Hint button: a plain-words hint for the first goal not met yet, based on the workspace now. */
  const reviewHint = useCallback(async (): Promise<{ goal: number; hint: Hint } | null> => {
    const lvl = curLevel(), start = startRef.current
    if (!lvl || !start) return null
    const { states } = await evaluate()
    const goal = states.findIndex(s => !s)
    const h = lvl.goals[goal]?.hint
    if (!h) return null
    const now = await takeSnapshot()
    await addCommands(now, commandsRef.current, failedRef.current)
    now.fired = firedRef.current
    now.since = goal > 0 ? latchedAtRef.current[goal - 1] ?? 0 : 0
    return { goal, hint: typeof h === 'function' ? h(now, start) : h }
  }, [evaluate]) // eslint-disable-line

  const writeTab = async (p: string) => {
    const m = findModel(p); if (!m) return
    const text = m.getValue()
    await pfs.writeFile(p, text, 'utf8')
    saved.current.set(p, text)
    setDirty(d => { const n = new Set(d); n.delete(p); return n })
  }
  const saveFile = (p: string | null) => { if (p) trackWs(`Save ${basename(p)}`, async () => { await writeTab(p); await refresh() }) }
  const saveAll = () => trackWs('Save all', async () => { for (const p of [...dirtyRef.current]) await writeTab(p); await refresh() })

  // ---------- explorer actions ----------
  const ask = (q: QuickState) => setQuick(q)
  const newFile = (dir: string) => {
    setExpanded(s => new Set(s).add(dir))
    ask({
      placeholder: 'File name (e.g. src/index.ts)', onSubmit: name => trackWs(`New file ${name}`, async () => {
        const p = join(dir, name.replace(/^\/+/, ''))
        if (await exists(p)) return say('A file or folder with that name already exists')
        await mkdirp(dirname(p)); await pfs.writeFile(p, '', 'utf8')
        await refresh(); openFile(p)
      }),
    })
  }
  const newFolder = (dir: string) => {
    setExpanded(s => new Set(s).add(dir))
    ask({
      placeholder: 'Folder name', onSubmit: name => trackWs(`New folder ${name}`, async () => {
        const p = join(dir, name.replace(/^\/+/, ''))
        if (await exists(p)) return say('A file or folder with that name already exists')
        await mkdirp(p); setExpanded(s => new Set(s).add(p)); await refresh()
      }),
    })
  }
  const rename = (node: FsNode) => ask({
    placeholder: 'New name', initial: node.name, onSubmit: name => trackWs(`Rename ${node.name} to ${name}`, async () => {
      const to = join(dirname(node.path), name)
      if (to === node.path) return
      if (await exists(to)) return say('Target already exists')
      const affected = tabsRef.current.filter(t => t === node.path || t.startsWith(node.path + '/'))
      closeTabs(affected, true)
      await copyRec(node.path, to); await rmrf(node.path)
      await refresh()
      if (!node.isDir) openFile(to)
    }),
  })
  const del = (node: FsNode) => {
    if (!window.confirm(`Delete '${node.name}'${node.isDir ? ' and its contents' : ''}?`)) return
    trackWs(`Delete ${node.name}`, async () => {
      closeTabs(tabsRef.current.filter(t => t === node.path || t.startsWith(node.path + '/')), true)
      await rmrf(node.path); await refresh()
    })
  }

  const upload = async (list: FileList | null) => {
    if (!list) return
    const files = Array.from(list) // the input is cleared right after this call
    await trackWs(`Upload ${files.length} file(s)`, async () => {
      for (const f of files) await pfs.writeFile(join(ROOT, f.name), new Uint8Array(await f.arrayBuffer()))
      await refresh()
    })
    say(`Uploaded ${files.length} file(s)`)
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
  const gitDo = (label: string, fn: () => Promise<unknown>) => () => trackWs(label, async () => {
    try { await fn() } catch (e: any) { say(String(e?.message || e)) }
    await refresh()
  })
  const scmInit = gitDo('Initialize repository', () => git.init({ fs: lfs, dir: ROOT, defaultBranch: 'main' }))
  const fileList = (f: string[]) => f.length === 1 ? f[0] : `${f.length} files`

  // ---------- quick pick ----------
  const chooseTheme = (t: Theme) => { changeUi(`Change theme to ${t.name}`, { theme: t }); setTheme(t) }
  const pickTheme = () => {
    const prev = theme
    setQuick({
      placeholder: 'Select Color Theme (Up/Down to preview)',
      activeLabel: theme.name,
      items: themes.map(t => ({ label: t.name, detail: t.type === 'dark' ? 'dark' : t.type === 'light' ? 'light' : 'high contrast', run: () => chooseTheme(t) })),
      onHighlight: it => { const t = themes.find(x => x.name === it?.label); if (t) { applyCssTheme(t); monaco.editor.setTheme(t.monaco) } },
      onCancel: () => setTheme(prev),
    })
  }
  useEffect(() => { try { localStorage.setItem('theme', theme.id) } catch { /* ignore */ } }, [theme])

  const commands = (): { label: string; detail?: string; run: () => void }[] => [
    { label: 'Preferences: Color Theme', run: pickTheme },
    { label: 'View: Toggle Sidebar', detail: `${MOD}+B`, run: toggleSidebar },
    { label: 'Help: Take IDE Tour', run: () => startTour() },
    { label: 'Level: Select Level...', run: () => setQuick({
      placeholder: 'Go to level',
      items: levels.map((l, i) => ({ label: i + '. ' + l.title, detail: `Unit ${l.unit + 1}: ${units[l.unit].title}` + (completed.has(l.id) ? ' ✓' : ''), run: () => goToLevel(i) })),
    }) },
    { label: 'File: New File...', run: () => newFile(ROOT) },
    { label: 'File: New Folder...', run: () => newFolder(ROOT) },
    { label: 'File: Save', detail: `${MOD}+S`, run: () => saveFile(active) },
    { label: 'File: Save All', run: saveAll },
    { label: 'File: Close Editor', detail: `${MOD}+${ALT}+W`, run: () => active && userClose([active]) },
    { label: 'File: Upload Files...', run: () => fileInput.current?.click() },
    { label: 'Terminal: Clear', run: () => termApi.current?.clear() },
    { label: 'Git: Initialize Repository', run: scmInit },
    ...themes.map(t => ({ label: 'Theme: ' + t.name, run: () => chooseTheme(t) })),
  ]
  const palette = () => setQuick({ placeholder: 'Type a command', items: commands() })

  // ---------- keyboard ----------
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); e.shiftKey ? saveAll() : saveFile(active) }
      else if (mod && e.key.toLowerCase() === 'b') { e.preventDefault(); toggleSidebar() }
      else if (mod && e.shiftKey && e.key.toLowerCase() === 'p' || e.key === 'F1') { e.preventDefault(); palette() }
      else if (mod && e.altKey && e.key.toLowerCase() === 'w') { e.preventDefault(); active && userClose([active]) }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }) // re-bind every render so handlers see fresh state

  // ---------- resizing ----------
  const drag = (kind: 'side' | 'panel') => (e: React.MouseEvent) => {
    e.preventDefault()
    const start = kind === 'side' ? sideW : panelH
    let last = start
    const move = (ev: MouseEvent) => {
      if (kind === 'side') setSideW(last = Math.max(160, Math.min(600, ev.clientX - 48)))
      else setPanelH(last = Math.max(80, Math.min(window.innerHeight - 200, window.innerHeight - 22 - ev.clientY)))
    }
    const up = () => {
      window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); document.body.classList.remove('dragging')
      if (last !== start) {
        if (kind === 'side') recordUi('Resize sidebar', { sideW: start }, { sideW: last })
        else recordUi('Resize panel', { panelH: start }, { panelH: last })
      }
    }
    document.body.classList.add('dragging')
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up)
  }

  const dragPane = (which: 'files' | 'scm') => (e: React.MouseEvent) => {
    e.preventDefault()
    const startY = e.clientY
    const start = which === 'files' ? filesH : scmH
    const total = sidebarRef.current?.clientHeight ?? 600
    let last = start
    const move = (ev: MouseEvent) => {
      const h = last = Math.max(48, Math.min(total - 120, start + ev.clientY - startY))
      which === 'files' ? setFilesH(h) : setScmH(h)
    }
    const up = () => {
      window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); document.body.classList.remove('dragging-row')
      if (last !== start) {
        if (which === 'files') recordUi('Resize Explorer', { filesH: start }, { filesH: last })
        else recordUi('Resize Source Control', { scmH: start }, { scmH: last })
      }
    }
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
      { label: 'Save', shortcut: `${MOD}+S`, run: () => saveFile(active), disabled: !active },
      { label: 'Save All', shortcut: `${MOD}+Shift+S`, run: saveAll },
      { sep: true },
      { label: 'Upload Files...', run: () => fileInput.current?.click() },
      { label: 'Close Editor', shortcut: `${MOD}+${ALT}+W`, run: () => active && userClose([active]), disabled: !active },
    ],
    View: [
      { label: 'Command Palette...', shortcut: `${MOD}+Shift+P`, run: palette },
      { sep: true },
      { label: 'Toggle Sidebar', shortcut: `${MOD}+B`, run: toggleSidebar },
      { sep: true },
      { label: 'Color Theme...', run: pickTheme },
      { sep: true },
      { label: 'Take IDE Tour', run: () => startTour() },
    ],
    Terminal: [
      { label: 'Clear Terminal', run: () => termApi.current?.clear() },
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
          <a className="tb-btn" href="https://github.com/jonnyjackson26/learn-git" target="_blank" rel="noopener noreferrer"
            title="Star this project on GitHub"><GitHubIcon /> Star on GitHub</a>
          <button className="tb-btn" title="Reset everything" onClick={() => setConfirmReset(true)}><UndoIcon /> Reset</button>
          <button className="tb-btn" title="Help" onClick={() => setHelpOpen(true)}><span className="help-mark">?</span> Help</button>
        </div>
      </div>

      <div className="main">
        <div className="activitybar">
          <div className="ab-top">
            <button className={'ab' + (sidebar ? ' on' : '')} title={`Files & Source Control (${MOD}+B)`} onClick={toggleSidebar}>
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
                  open: userOpen, refresh, newFile, newFolder, contextMenu: explorerMenu,
                  toggle: toggleFolder,
                }} />
              <div className="sash-row" onMouseDown={dragPane('files')} />
              <Scm isRepo={repo} branch={branch} rows={rows} merging={merging} conflicts={conflicts} open={scmOpen} setOpen={o => changeUi(`${o ? 'Expand' : 'Collapse'} Source Control`, { scmOpen: o })}
                style={!scmOpen ? { height: 'auto' } : graphOpen ? { height: scmH } : { flex: '1 1 0' }}
                onInit={scmInit}
                onStage={f => gitDo(`Stage ${fileList(f)}`, () => stagePaths(f))()} onUnstage={f => gitDo(`Unstage ${fileList(f)}`, () => unstagePaths(f))()}
                onDiscard={f => { if (window.confirm(`Discard changes to ${f.length} file(s)?`)) gitDo(`Discard changes to ${fileList(f)}`, () => discardPaths(f))() }}
                onCommit={m => gitDo(`Commit "${m}"`, () => commitAll(m))()}
                onOpen={r => userOpen(join(ROOT, r))} />
              <div className="sash-row" onMouseDown={dragPane('scm')} />
              <GraphPane graph={graph} isRepo={repo} open={graphOpen} setOpen={o => changeUi(`${o ? 'Expand' : 'Collapse'} Graph`, { graphOpen: o })} style={graphOpen ? undefined : { flex: 'none', height: 'auto' }} />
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
              <div key={p} className={'tab' + (p === active ? ' active' : '')} onClick={() => switchView({ active: p })}
                onAuxClick={e => { if (e.button === 1) userClose([p]) }} title={rel(p)}>
                <FileGlyph name={basename(p)} />
                <span className={marks[rel(p)] ? 'g-' + marks[rel(p)] : ''}>{basename(p)}</span>
                <span className="tab-close" onClick={e => { e.stopPropagation(); userClose([p]) }}>
                  {dirty.has(p) ? <DotIcon /> : <CloseIcon />}
                </span>
              </div>
            ))}
            <div className="tab-actions">
              {/* aria-disabled instead of disabled, so the "Nothing to undo" tooltip still shows */}
              <button className="tb-btn" aria-disabled={!hist.nextUndo} onClick={() => hist.undo()}
                title={hist.nextUndo ? `Undo: ${hist.nextUndo.label}` : 'Nothing to undo'}><UndoIcon /></button>
              <button className="tb-btn" aria-disabled={!hist.nextRedo} onClick={() => hist.redo()}
                title={hist.nextRedo ? `Redo: ${hist.nextRedo.label}` : 'Nothing to redo'}><RedoIcon /></button>
            </div>
          </div>
          {active && <div className="crumbs">{rel(active).split('/').join(' › ')}</div>}

          <div className="editor-area">
            {/* both pinned pages stay mounted (just hidden) so each keeps its scroll position */}
            <div className={'page-host' + (!active && page === 'instructions' ? '' : ' hidden')}>
              <Instructions level={levels[levelIdx]} index={levelIdx} total={levels.length}
                goalState={goalState} done={levelDone} onContinue={() => { continueLevel().then(r => { if (r.advanced) setClearSig(n => n + 1) }) }}
                getHint={reviewHint} />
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
              <button title="Clear" onClick={() => termApi.current?.clear()}>⌫</button>
              {(() => {
                const big = Math.max(170, Math.min(window.innerHeight - 200, Math.round(window.innerHeight * 0.7)))
                const maxed = panelH >= big - 4
                return <button title={maxed ? 'Restore terminal size' : 'Make terminal bigger'}
                  onClick={() => {
                    if (maxed) changeUi('Restore terminal size', { panelH: Math.min(restoreH.current, big - 40) })
                    else { restoreH.current = panelH; changeUi('Maximize terminal', { panelH: big }) }
                  }}>{maxed ? <RestoreIcon /> : <MaximizeIcon />}</button>
              })()}
            </div>
            <TerminalPanel theme={theme} visible height={panelH} onFsChange={refresh} clearSignal={clearSig} onContinue={continueLevel} onTour={() => startTour()} getHint={getHint}
              track={trackWs} apiRef={termApi} onCleared={(undo, redo) => hist.push({ label: 'Clear terminal', undo, redo })}
              onCommand={line => { commandsRef.current = [...commandsRef.current, line]; store('lg.cmds', JSON.stringify(commandsRef.current)) }}
              onCommandFailed={() => {
                const i = commandsRef.current.length - 1
                if (i >= 0 && !failedRef.current.includes(i)) { failedRef.current = [...failedRef.current, i]; store('lg.failed', JSON.stringify(failedRef.current)) }
              }} />
          </div>
        </div>
      </div>

      <div className="statusbar">
        <div className="sb-left">
          <span className="sb-item" onClick={() => changeUi('Show sidebar', { sidebar: true })}><BranchIcon /> {repo ? branch ?? 'detached HEAD' : 'no repo'}</span>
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
      {touring && <Tour onClose={endTour} steps={touring.steps} />}
      <input ref={fileInput} type="file" multiple hidden onChange={e => { upload(e.target.files); e.target.value = '' }} />
    </div>
  )
}

const MaximizeIcon = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M3.5 10.5 8 6l4.5 4.5" /></svg>
const RestoreIcon = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M3.5 5.5 8 10l4.5-4.5" /></svg>
