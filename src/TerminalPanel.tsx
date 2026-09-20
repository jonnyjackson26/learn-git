import { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { HELP, runGit, tokenize, currentBranch, isRepo } from './gitShell'
import { termTheme, Theme } from './themes'

interface Props {
  theme: Theme
  visible: boolean
  height: number
  onFsChange: () => void | Promise<void>
  clearSignal: number
  /** `continue` / `c`: try to advance to the next level */
  onContinue: () => Promise<{ advanced: boolean; message?: string }>
  /** called after each git command; returns a one-time hint to print (or null) */
  getHint: () => string | null
  /** every non-empty line the user submits */
  onCommand: (line: string) => void
}

export default function TerminalPanel({ theme, visible, height, onFsChange, clearSignal, onContinue, getHint, onCommand }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const term = useRef<Terminal>()
  const fit = useRef<FitAddon>()
  const fsCb = useRef(onFsChange)
  fsCb.current = onFsChange
  const contRef = useRef(onContinue); contRef.current = onContinue
  const hintRef = useRef(getHint); hintRef.current = getHint
  const cmdRef = useRef(onCommand); cmdRef.current = onCommand
  const resetRef = useRef<() => void>()

  useEffect(() => {
    const t = new Terminal({
      fontFamily: 'Consolas, "Courier New", monospace', fontSize: 14, cursorBlink: true,
      theme: termTheme(theme), convertEol: false, scrollback: 5000,
    })
    const f = new FitAddon()
    t.loadAddon(f)
    t.open(host.current!)
    term.current = t; fit.current = f

    let buf = '', cursor = 0, busy = false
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
    t.writeln('\x1b[1mLearn Git terminal\x1b[0m — git commands only (isomorphic-git). Type \x1b[36mhelp\x1b[0m.')
    prompt()

    const exec = async (line: string) => {
      const args = tokenize(line.trim())
      if (!args.length) return
      const [bin, ...rest] = args
      cmdRef.current(line.trim())
      if (bin === 'clear' || bin === 'cls') { t.clear(); t.write('\x1b[2J\x1b[H'); return }
      if (bin === 'help') { t.write(HELP.replace(/\n/g, '\r\n') + '\r\n'); return }
      if (bin === 'continue' || bin === 'c') {
        const r = await contRef.current()
        if (r.advanced) { t.clear(); t.write('\x1b[2J\x1b[H') }
        else if (r.message) t.write(r.message.replace(/\n/g, '\r\n') + '\r\n')
        return
      }
      if (bin !== 'git') {
        t.write(`\x1b[31mCommand not allowed: '${bin}'. This terminal only runs git commands (plus help, clear and continue).\x1b[0m\r\n`)
        return
      }
      try {
        await runGit(rest, { write: s => t.write(s), onFsChange: () => fsCb.current() })
      } catch (e: any) {
        t.write(`\x1b[31m${String(e?.message || e).replace(/\n/g, '\r\n')}\x1b[0m\r\n`)
      }
      await fsCb.current()
      const hint = hintRef.current()
      if (hint) t.write(`\r\n\x1b[32m${hint}\x1b[0m\r\n`)
    }

    const d = t.onData(async data => {
      if (busy) return
      if (data === '\r') {
        t.write('\r\n')
        const line = buf
        buf = ''; cursor = 0
        if (line.trim()) { history.push(line); hIdx = history.length }
        busy = true
        await exec(line)
        busy = false
        prompt()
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
    })

    const ro = new ResizeObserver(() => { try { f.fit() } catch { /* hidden */ } })
    ro.observe(host.current!)
    return () => { d.dispose(); ro.disconnect(); t.dispose() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { if (term.current) term.current.options.theme = termTheme(theme) }, [theme])
  useEffect(() => { if (visible) { setTimeout(() => { try { fit.current?.fit() } catch { /* noop */ } term.current?.focus() }, 0) } }, [visible, height])
  useEffect(() => { if (clearSignal) resetRef.current?.() }, [clearSignal])

  return <div ref={host} className="term-host" />
}
