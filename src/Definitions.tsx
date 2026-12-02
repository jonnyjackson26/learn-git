import { useEffect, useMemo, useRef } from 'react'
import { marked } from 'marked'
import { Term, categories, terms } from './content/definitions'

interface Props {
  /** term to scroll to and highlight; `n` changes on every click so the same term can be re-focused */
  focus: { id: string; n: number } | null
  onShowMe: (t: Term) => void
  /** set when opened from a lesson term's popover: shows a "Back to lesson" button */
  onBack?: () => void
}

/** sort key: ignore leading punctuation so ".gitignore" sorts under G */
const key = (t: Term) => t.term.replace(/^[^A-Za-z0-9]+/, '').toLowerCase()

export default function Definitions({ focus, onShowMe, onBack }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const groups = useMemo(() => categories.map(c => ({
    ...c, items: terms.filter(t => t.category === c.id).sort((a, b) => key(a).localeCompare(key(b))),
  })), [])

  useEffect(() => {
    if (!focus) return
    const el = scroller.current?.querySelector<HTMLElement>(`[data-def="${focus.id}"]`)
    if (!el) return
    el.scrollIntoView({ block: 'start' })
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash') // restart the animation
  }, [focus])

  return (
    <div className="page-scroll" ref={scroller}>
      {onBack && <div className="defs-back"><div><button className="btn secondary" onClick={onBack}>← Back to lesson</button></div></div>}
      <div className="page defs">
        <h1>Definitions</h1>
        {groups.map(g => (
          <section key={g.id}>
            <h2>{g.title}</h2>
            {g.items.map(t => (
              <div key={t.id} className="def" data-def={t.id}>
                <h3>{t.term}</h3>
                <p dangerouslySetInnerHTML={{ __html: marked.parseInline(t.def, { async: false }) as string }} />
                {t.spotlight && <button className="btn secondary def-show" onClick={() => onShowMe(t)}>Show me</button>}
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
