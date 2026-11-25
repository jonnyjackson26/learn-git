import { useEffect, useMemo, useRef } from 'react'
import { marked } from 'marked'

export const START_TOUR_EVENT = 'learn-git:start-tour'
/** CustomEvent<string> with a term id: open the Definitions tab at that term (App listens). */
export const DEFINE_EVENT = 'learn-git:define'

const BOOK = '<svg class="term-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M8 4C6.5 2.8 4.5 2.5 1.5 2.8v9.6c3-.3 5 0 6.5 1.2 1.5-1.2 3.5-1.5 6.5-1.2V2.8C11.5 2.5 9.5 2.8 8 4Zm0 0v9.6"/></svg>'

/** `[text](term:id)` links become clickable term links with a book icon. */
const linkTerms = (html: string) =>
  html.replace(/<a href="term:([\w-]+)">([\s\S]*?)<\/a>/g,
    (_, id, text) => `<a class="term" href="#" data-term="${id}" title="See definition">${text}${BOOK}</a>`)

/** Renders markdown. Content is authored in-repo, so it is trusted. */
export function Markdown({ body }: { body: string }) {
  const html = useMemo(() => linkTerms(marked.parse(body, { async: false }) as string), [body])
  const ref = useRef<HTMLElement>(null)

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

  // A term link opens its definition. A markdown link to "#tour" starts the IDE tour (App listens for this event).
  const onClick = (e: React.MouseEvent) => {
    const term = (e.target as HTMLElement).closest<HTMLElement>('a.term')
    if (term) {
      e.preventDefault()
      window.dispatchEvent(new CustomEvent(DEFINE_EVENT, { detail: term.dataset.term }))
      return
    }
    if ((e.target as HTMLElement).closest('a[href="#tour"]')) {
      e.preventDefault()
      window.dispatchEvent(new Event(START_TOUR_EVENT))
    }
  }

  return <article ref={ref} className="page" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
}
