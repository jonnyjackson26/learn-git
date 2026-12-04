import { MutableRefObject, useEffect, useRef, useState } from 'react'
import { IMarker, Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { SerializeAddon } from '@xterm/addon-serialize'
import { HELP, GIT_COMMANDS, cmdStyle as k, runGit, tokenize, currentBranch, isRepo } from './gitShell'
import { termTheme, Theme } from './themes'

const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPod|iPhone|iPad/i.test(navigator.platform ?? '')

interface Props {
  theme: Theme
  visible: boolean
  height: number
  onFsChange: () => void | Promise<void>
  clearSignal: number
  /** `continue` / `c`: try to advance to the next level */
  onContinue: () => Promise<{ advanced: boolean; message?: string }>
  /** `tour`: start the IDE tour */
  onTour: () => void
  /** called after each git command; returns a one-time hint to print (or null) */
  getHint: () => string | null
  /** every non-empty line the user submits */
  onCommand: (line: string) => void
  /** the git command just recorded with onCommand failed (printed an error) */
  onCommandFailed: () => void
  /** run a git command as one undoable step */
  track: (label: string, fn: () => Promise<void>) => Promise<void>
  /** a clear happened; `undo` brings the old screen back, `redo` clears again */
  onCleared: (undo: () => void, redo: () => void) => void
  /** lets the app clear the screen as an undoable step (Clear button / menu) */
  apiRef: MutableRefObject<{ clear: () => void } | null>
}

export default function TerminalPanel({ theme, visible, height, onFsChange, clearSignal, onContinue, onTour, getHint, onCommand, onCommandFailed, track, onCleared, apiRef }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const term = useRef<Terminal>()
  const fit = useRef<FitAddon>()
  const fsCb = useRef(onFsChange)
  fsCb.current = onFsChange
  const contRef = useRef(onContinue); contRef.current = onContinue
  const tourRef = useRef(onTour); tourRef.current = onTour
  const hintRef = useRef(getHint); hintRef.current = getHint
  const cmdRef = useRef(onCommand); cmdRef.current = onCommand
  const failRef = useRef(onCommandFailed); failRef.current = onCommandFailed
  const trackRef = useRef(track); trackRef.current = track
  const clearedRef = useRef(onCleared); clearedRef.current = onCleared
  const resetRef = useRef<() => void>()
  const scrollRef = useRef<{ up: () => void; down: () => void }>()
  // Ctrl+C tip popup: null = hidden; otherwise whether text was selected when Ctrl+C was pressed
  const [tip, setTip] = useState<null | { hadSelection: boolean }>(null)
  const tipTimer = useRef<number>()
  // Lines of the latest command's output hidden above / below the visible area (0 = nothing hidden)
  const [hidden, setHidden] = useState({ above: 0, below: 0 })
  const lastCmd = useRef<IMarker>()
  const showTip = (hadSelection: boolean) => {
    setTip({ hadSelection })
    window.clearTimeout(tipTimer.current)
    tipTimer.current = window.setTimeout(() => setTip(null), 7000)
  }

  useEffect(() => {
    const t = new Terminal({
      fontFamily: 'Consolas, "Courier New", monospace', fontSize: 14, cursorBlink: true,
      theme: termTheme(theme), convertEol: false, scrollback: 5000,
    })
    const f = new FitAddon()
    t.loadAddon(f)
    const ser = new SerializeAddon()
    t.loadAddon(ser)
    t.open(host.current!)
    term.current = t; fit.current = f

    let buf = '', cursor = 0
    const history: string[] = []
    let hIdx = 0

    const prompt = async () => {
      const br = (await isRepo()) ? await currentBranch() : null
      t.write(`\x1b[32mworkspace\x1b[0m${br ? ` \x1b[36m(${br})\x1b[0m` : ''} \x1b[33m$\x1b[0m `)
    }
    const redraw = () => {
      t.write('\x1b[2K\r')
      // re-render prompt-less line: move to col after prompt by rewriting whole line
      promptLen().then(p => { t.write(p.text + buf); t.write('\x1b[' + (p.len + cursor + 1) + 'G') })
    }
    const promptLen = async () => {
      const br = (await isRepo()) ? await currentBranch() : null
      const plain = `workspace${br ? ` (${br})` : ''} $ `
      const text = `\x1b[32mworkspace\x1b[0m${br ? ` \x1b[36m(${br})\x1b[0m` : ''} \x1b[33m$\x1b[0m `
      return { text, len: plain.length }
    }

    resetRef.current = () => { buf = ''; cursor = 0; t.clear(); t.write('\x1b[2J\x1b[H'); prompt() }
    // Undoable clear: keep a copy of the screen so undo can bring it back. Whatever is being typed
    // on the prompt line survives both directions.
    const wipe = () => { t.clear(); t.write('\x1b[2J\x1b[H') }
    const reprompt = () => promptLen().then(p => { t.write(p.text + buf); t.write('\x1b[' + (p.len + cursor + 1) + 'G') })
    const clearTracked = (withPrompt: boolean) => {
      const saved = ser.serialize()
      wipe()
      if (withPrompt) reprompt()
      clearedRef.current(
        () => { t.reset(); t.write(saved + '\r\n'); reprompt() },
        () => { wipe(); reprompt() },
      )
    }
    apiRef.current = { clear: () => clearTracked(true) }

    t.writeln(`Type git commands here and press Enter. New here? Type ${k('help')} or ${k('tour')}.`)
    prompt()

    const exec = async (line: string) => {
      const args = tokenize(line.trim())
      if (!args.length) return
      const [bin, ...rest] = args
      cmdRef.current(line.trim())
      if (bin === 'clear' || bin === 'cls') { clearTracked(false); return }
      if (bin === 'help') { t.write(HELP.replace(/\n/g, '\r\n') + '\r\n'); return }
      if (bin === 'tour') { tourRef.current(); return }
      if (bin === 'continue' || bin === 'c') {
        const r = await contRef.current()
        if (r.advanced) { t.clear(); t.write('\x1b[2J\x1b[H') }
        else if (r.message) t.write(r.message.replace(/\n/g, '\r\n') + '\r\n')
        return
      }
      if (bin !== 'git') {
        // Friendly nudge instead of a bare refusal. The rest of the line is kept as typed.
        const y = (s: string) => `\x1b[33m${s}\x1b[0m`
        const lower = bin.toLowerCase()
        const after = line.trim().slice(bin.length)
        if (['help', 'tour', 'continue', 'c', 'clear', 'cls', 'git'].includes(lower))
          t.write(y('Commands are lowercase. Try: ') + k(lower + after) + '\r\n')
        else if (GIT_COMMANDS.includes(lower))
          t.write(k(lower) + y(' is a git command. Try: ') + k('git ' + lower + after) + '\r\n')
        else
          t.write(y('This terminal only understands git commands. Type ') + k('help') + y(' to see what you can do.') + '\r\n')
        return
      }
      await trackRef.current(line.trim(), async () => {
        try {
          await runGit(rest, { write: s => t.write(s), onFsChange: () => fsCb.current(), onFail: () => failRef.current() })
        } catch (e: any) {
          failRef.current()
          t.write(`\x1b[31m${String(e?.message || e).replace(/\n/g, '\r\n')}\x1b[0m\r\n`)
        }
        await fsCb.current()
      })
      const hint = hintRef.current()
      if (hint) t.write(`\r\n\x1b[32m${hint}\x1b[0m\r\n`)
    }

    // ---- clipboard, like a real terminal ----
    // Ctrl+C always interrupts. Copy: select text (copies automatically, like Git Bash),
    // Ctrl+Shift+C, Ctrl+Insert or Cmd+C. Paste: Ctrl+V, Ctrl+Shift+V, Shift+Insert or Cmd+V.
    // Right-click copies the selection, or pastes when nothing is selected.
    const copySelection = () => {
      const sel = t.getSelection()
      if (sel) navigator.clipboard?.writeText(sel).catch(() => { /* clipboard blocked */ })
    }
    t.attachCustomKeyEventHandler(e => {
      if (e.type !== 'keydown') return true
      const key = e.key.toLowerCase()
      const isCopy = (e.ctrlKey && e.shiftKey && key === 'c') || (e.metaKey && key === 'c') || (e.ctrlKey && key === 'insert')
      const isPaste = (e.ctrlKey && key === 'v') || (e.metaKey && key === 'v') || (e.shiftKey && key === 'insert')
      if (isCopy) { e.preventDefault(); copySelection(); return false }
      // Plain Ctrl+C still interrupts (below), but beginners usually mean "copy", so explain.
      if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && key === 'c') showTip(t.hasSelection())
      // Don't let xterm send ^V; the browser's own paste event then delivers the text via onData.
      if (isPaste) return false
      return true
    })
    const selSub = t.onSelectionChange(() => { if (t.hasSelection()) copySelection() })
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault()
      if (t.hasSelection()) { copySelection(); t.clearSelection() }
      else navigator.clipboard?.readText().then(text => { if (text) t.paste(text) }).catch(() => { /* not allowed */ })
    }
    host.current!.addEventListener('contextmenu', onContextMenu)

    // Input is handled one piece at a time, in order. A paste arrives as one chunk; it is split so
    // each line break runs that line, like pasting several commands into a real shell. Keys typed
    // while a command is running wait their turn instead of being dropped.
    let queue = Promise.resolve()
    const d = t.onData(data => {
      const parts = data.length > 1 && !data.startsWith('\x1b')
        ? data.replace(/\r\n|\n/g, '\r').replace(/\t/g, ' ').replace(/[\x00-\x0c\x0e-\x1f]/g, '').split(/(\r)/).filter(Boolean)
        : [data]
      queue = queue.then(async () => { for (const p of parts) await handleInput(p) })
    })

    const handleInput = async (data: string) => {
      if (data === '\r') {
        // Mark the command line, so long output can be shown from its start and the
        // "more lines above" pill knows where this command's output begins.
        lastCmd.current?.dispose()
        const mark = lastCmd.current = t.registerMarker(0)
        t.write('\r\n')
        const line = buf
        buf = ''; cursor = 0
        if (line.trim()) { history.push(line); hIdx = history.length }
        await exec(line)
        await prompt()
        // Output taller than the terminal: show it from the top (newest commits in git log are
        // there) instead of the bottom. Typing anything jumps back down to the prompt.
        t.write('', () => {
          const end = t.buffer.active.baseY + t.buffer.active.cursorY
          if (mark && !mark.isDisposed && end - mark.line >= t.rows) t.scrollToLine(mark.line)
          updateHidden()
        })
      } else if (data === '\x7f') {
        if (cursor > 0) { buf = buf.slice(0, cursor - 1) + buf.slice(cursor); cursor--; redraw() }
      } else if (data === '\x03') {
        t.write('^C\r\n'); buf = ''; cursor = 0; prompt()
      } else if (data === '\x0c') {
        t.write('\x1b[2J\x1b[H'); redraw()
      } else if (data === '\x1b[A') {
        if (hIdx > 0) { hIdx--; buf = history[hIdx]; cursor = buf.length; redraw() }
      } else if (data === '\x1b[B') {
        if (hIdx < history.length) { hIdx++; buf = history[hIdx] ?? ''; cursor = buf.length; redraw() }
      } else if (data === '\x1b[D') {
        if (cursor > 0) { cursor--; t.write(data) }
      } else if (data === '\x1b[C') {
        if (cursor < buf.length) { cursor++; t.write(data) }
      } else if (data === '\x1b[H') { cursor = 0; redraw() }
      else if (data === '\x1b[F') { cursor = buf.length; redraw() }
      else if (data >= ' ' && !data.startsWith('\x1b')) {
        buf = buf.slice(0, cursor) + data + buf.slice(cursor)
        cursor += data.length
        if (cursor === buf.length) t.write(data); else redraw()
      }
    }

    // ---- "more lines above / below" pills ----
    const updateHidden = () => {
      const b = t.buffer.active
      const m = lastCmd.current
      const above = m && !m.isDisposed ? Math.max(0, b.viewportY - m.line) : 0
      const below = Math.max(0, b.baseY - b.viewportY)
      setHidden(h => (h.above === above && h.below === below ? h : { above, below }))
    }
    scrollRef.current = {
      up: () => { const m = lastCmd.current; if (m && !m.isDisposed) t.scrollToLine(m.line); t.focus() },
      down: () => { t.scrollToBottom(); t.focus() },
    }
    const scrollSub = t.onScroll(updateHidden)
    const parsedSub = t.onWriteParsed(updateHidden)
    const viewport = host.current!.querySelector('.xterm-viewport')
    viewport?.addEventListener('scroll', updateHidden)

    const ro = new ResizeObserver(() => { try { f.fit() } catch { /* hidden */ } updateHidden() })
    const hostEl = host.current!
    ro.observe(hostEl)
    return () => {
      d.dispose(); selSub.dispose(); scrollSub.dispose(); parsedSub.dispose(); viewport?.removeEventListener('scroll', updateHidden)
      hostEl.removeEventListener('contextmenu', onContextMenu); ro.disconnect(); t.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { if (term.current) term.current.options.theme = termTheme(theme) }, [theme])
  useEffect(() => { if (visible) { setTimeout(() => { try { fit.current?.fit() } catch { /* noop */ } term.current?.focus() }, 0) } }, [visible, height])
  useEffect(() => { if (clearSignal) resetRef.current?.() }, [clearSignal])

  useEffect(() => () => window.clearTimeout(tipTimer.current), [])

  return <>
    <div ref={host} className="term-host" />
    {hidden.above > 0 && (
      <button className="term-more up" onClick={() => scrollRef.current?.up()}>
        ▲ {hidden.above} more {hidden.above === 1 ? 'line' : 'lines'} above, scroll up
      </button>
    )}
    {hidden.below > 0 && (
      <button className="term-more down" onClick={() => scrollRef.current?.down()}>
        ▼ {hidden.below} more {hidden.below === 1 ? 'line' : 'lines'} below
      </button>
    )}
    {tip && (
      <div className="ctrlc-tip" role="status">
        <button className="ctrlc-tip-close" title="Dismiss" onClick={() => { setTip(null); term.current?.focus() }}>×</button>
        <strong>Heads up: Ctrl+C cancels in a terminal, it doesn't copy!</strong>
        <p>
          {tip.hadSelection
            ? 'No worries, your selected text was already copied when you selected it.'
            : 'It stops whatever you were typing, which is handy when you want to start over.'}
        </p>
        <p>
          <b>Copy:</b> {isMac ? 'Cmd+C or select text.' : 'select text with your mouse.'}{' '}
          <b>Paste:</b> {isMac ? 'Cmd+V' : 'Ctrl+V'} or right-click.
        </p>
      </div>
    )}
  </>

}
