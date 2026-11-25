import { useEffect, useMemo, useRef } from 'react'
import { marked } from 'marked'

export const START_TOUR_EVENT = 'learn-git:start-tour'

/** Renders markdown. Content is authored in-repo, so it is trusted. */
export function Markdown({ body }: { body: string }) {
  const html = useMemo(() => marked.parse(body, { async: false }) as string, [body])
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

  // A markdown link to "#tour" starts the IDE tour (App listens for this event).
  const onClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a[href="#tour"]')) {
      e.preventDefault()
      window.dispatchEvent(new Event(START_TOUR_EVENT))
    }
  }

  return <article ref={ref} className="page" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
}
