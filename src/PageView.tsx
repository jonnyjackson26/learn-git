import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { marked } from 'marked'
import { terms } from './content/definitions'

export const START_TOUR_EVENT = 'learn-git:start-tour'
/** CustomEvent<string> with a term id: open the Definitions tab at that term (App listens). */
export const DEFINE_EVENT = 'learn-git:define'
/** CustomEvent<string> with a term id: spotlight that IDE part, like the Definitions tab's "Show me" (App listens). */
export const SHOW_ME_EVENT = 'learn-git:show-me'

const BOOK = '<svg class="term-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M8 4C6.5 2.8 4.5 2.5 1.5 2.8v9.6c3-.3 5 0 6.5 1.2 1.5-1.2 3.5-1.5 6.5-1.2V2.8C11.5 2.5 9.5 2.8 8 4Zm0 0v9.6"/></svg>'
const TARGET = '<svg class="term-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="8" cy="8" r="5"/><circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none"/><path d="M8 1v2.5M8 12.5V15M1 8h2.5M12.5 8H15"/></svg>'

const termById = new Map(terms.map(t => [t.id, t]))

/** `[text](term:id)` links become term links: a crosshair icon for IDE parts (click to highlight), a book for the rest. */
const linkTerms = (html: string) =>
  html.replace(/<a href="term:([\w-]+)">([\s\S]*?)<\/a>/g, (_, id, text) => {
    const ide = !!termById.get(id)?.spotlight
    return `<a class="term${ide ? ' ide' : ''}" href="#" data-term="${id}">${text}${ide ? TARGET : BOOK}</a>`
  })
  // web links (and site files like /THIRD-PARTY-NOTICES.txt) open in a new tab, so following one doesn't leave the app
  .replace(/<a href="((?:https?:|\/)[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"')

type Pop = { id: string; anchor: HTMLElement; pinned: boolean }
const GAP = 6, EDGE = 8

/** The definition card shown when hovering (or, for non-IDE terms, clicking) a term link. */
function TermPopover({ pop, onEnter, onLeave, onClose }: { pop: Pop; onEnter: () => void; onLeave: () => void; onClose: () => void }) {
  const t = termById.get(pop.id)
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  useLayoutEffect(() => {
    const c = ref.current
    if (!c) return
    // a term that wraps onto two lines: anchor to its first line
    const r = pop.anchor.getClientRects()[0] ?? pop.anchor.getBoundingClientRect()
    const w = c.offsetWidth, h = c.offsetHeight
    const left = Math.max(EDGE, Math.min(r.left, window.innerWidth - w - EDGE))
    const below = r.bottom + GAP
    const top = below + h <= window.innerHeight - EDGE ? below : Math.max(EDGE, r.top - GAP - h)
    setPos({ top, left })
  }, [pop])
  if (!t) return null
  const def = marked.parseInline(t.def, { async: false }) as string
  return createPortal(
    <div ref={ref} className={'term-pop' + (pop.pinned ? ' pinned' : '')} role="tooltip"
      style={pos ?? { top: 0, left: 0, visibility: 'hidden' }} onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <b className="term-pop-title">{t.term}</b>
      <p dangerouslySetInnerHTML={{ __html: def }} />
      <div className="term-pop-foot">
        {t.spotlight && <span className="term-pop-hint">Click to highlight it</span>}
        <span className="spacer" />
        <a href="#" onClick={e => {
          e.preventDefault(); onClose()
          window.dispatchEvent(new CustomEvent(DEFINE_EVENT, { detail: t.id }))
        }}>All definitions →</a>
      </div>
    </div>,
    document.body,
  )
}

const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPod|iPhone|iPad/i.test(navigator.platform ?? '')

function adaptTerminalTips(text: string): string {
  if (!isMac) return text
  return text
    .replace(
      "(**Ctrl+C** doesn't copy in a terminal: it cancels whatever you're typing.)",
      "(**Ctrl+C** cancels whatever you're typing; use **Cmd+C** or select text to copy.)",
    )
    .replace('**Ctrl+V**', '**Cmd+V**')
}

/** Renders markdown. Content is authored in-repo, so it is trusted. */
export function Markdown({ body }: { body: string }) {
  const html = useMemo(() => linkTerms(marked.parse(adaptTerminalTips(body), { async: false }) as string), [body])
  const ref = useRef<HTMLElement>(null)
  const [pop, setPop] = useState<Pop | null>(null)
  const showT = useRef<number>(), hideT = useRef<number>()

  // When a collapsed section (e.g. a demo "Help" section) opens, start its videos from the top.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onToggle = (e: Event) => {
      const details = e.target as HTMLDetailsElement
      if (!details.open) return
      details.querySelectorAll('video').forEach(v => { v.currentTime = 0; v.play().catch(() => {}) })
    }
    el.addEventListener('toggle', onToggle, true) // toggle doesn't bubble, so capture it
    return () => el.removeEventListener('toggle', onToggle, true)
  }, [])

  // ---------- term popover ----------
  const close = () => { clearTimeout(showT.current); clearTimeout(hideT.current); setPop(null) }
  const cancelHide = () => clearTimeout(hideT.current)
  const scheduleHide = () => {
    cancelHide()
    hideT.current = window.setTimeout(() => setPop(p => (p?.pinned ? p : null)), 150)
  }
  useEffect(() => () => { clearTimeout(showT.current); clearTimeout(hideT.current) }, [])
  useEffect(close, [body]) // a new page: drop the old page's popover

  // While a popover is open: Escape, scrolling, resizing or clicking elsewhere closes it.
  useEffect(() => {
    if (!pop) return
    const inside = (n: EventTarget | null) =>
      n instanceof Node && (pop.anchor.contains(n) || !!document.querySelector('.term-pop')?.contains(n))
    const down = (e: MouseEvent) => { if (!inside(e.target)) close() }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const scroll = (e: Event) => { if (!inside(e.target)) close() }
    window.addEventListener('mousedown', down, true)
    window.addEventListener('keydown', key, true)
    window.addEventListener('scroll', scroll, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('mousedown', down, true)
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', close)
    }
  }, [pop])

  const termAt = (n: EventTarget | null) => (n instanceof Element ? n.closest<HTMLElement>('a.term') : null)
  const onMouseOver = (e: React.MouseEvent) => {
    const a = termAt(e.target)
    if (!a) return
    cancelHide(); clearTimeout(showT.current)
    showT.current = window.setTimeout(() =>
      setPop(p => (p?.anchor === a ? p : { id: a.dataset.term!, anchor: a, pinned: false })), 150)
  }
  const onMouseOut = (e: React.MouseEvent) => {
    const a = termAt(e.target)
    if (!a || a.contains(e.relatedTarget as Node | null)) return
    clearTimeout(showT.current); scheduleHide()
  }

  // An IDE term spotlights that part of the screen; any other term pins its popover open.
  // A markdown link to "#tour" starts the IDE tour (App listens for this event).
  const onClick = (e: React.MouseEvent) => {
    const a = termAt(e.target)
    if (a) {
      e.preventDefault()
      const id = a.dataset.term!
      if (termById.get(id)?.spotlight) {
        close()
        window.dispatchEvent(new CustomEvent(SHOW_ME_EVENT, { detail: id }))
      } else {
        clearTimeout(showT.current)
        setPop(p => (p?.anchor === a && p.pinned ? null : { id, anchor: a, pinned: true }))
      }
      return
    }
    if ((e.target as HTMLElement).closest('a[href="#tour"]')) {
      e.preventDefault()
      window.dispatchEvent(new Event(START_TOUR_EVENT))
    }
  }

  return (
    <>
      <article ref={ref} className="page" onClick={onClick} onMouseOver={onMouseOver} onMouseOut={onMouseOut}
        dangerouslySetInnerHTML={{ __html: html }} />
      {pop && <TermPopover pop={pop} onEnter={cancelHide} onLeave={scheduleHide} onClose={close} />}
    </>
  )
}
