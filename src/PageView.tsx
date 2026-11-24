import { useEffect, useMemo, useRef } from 'react'
import { marked } from 'marked'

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

  return <article ref={ref} className="page" dangerouslySetInnerHTML={{ __html: html }} />
}
