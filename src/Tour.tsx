import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { TourStep, tourSteps } from './content/tour'

type Rect = { top: number; left: number; width: number; height: number }
type Side = 'right' | 'left' | 'bottom' | 'top' | 'inside'
type Placement = { side: Side; top: number; left: number; arrow: number }

const PAD = 4      // spotlight padding around the target
const GAP = 14     // distance between spotlight and card
const EDGE = 8     // min distance from card to the window edge

/** Bounding box of every element matching the step's selectors, padded and kept inside the window. */
function measure(step: TourStep): Rect | null {
  let t = Infinity, l = Infinity, r = -Infinity, b = -Infinity
  for (const sel of step.target) {
    for (const el of Array.from(document.querySelectorAll(sel))) {
      const x = el.getBoundingClientRect()
      if (!x.width || !x.height) continue
      t = Math.min(t, x.top); l = Math.min(l, x.left); r = Math.max(r, x.right); b = Math.max(b, x.bottom)
    }
  }
  if (t === Infinity) return null
  const vw = window.innerWidth, vh = window.innerHeight
  t = Math.max(2, t - PAD); l = Math.max(2, l - PAD); r = Math.min(vw - 2, r + PAD); b = Math.min(vh - 2, b + PAD)
  return { top: t, left: l, width: r - l, height: b - t }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** Put the card on the first side of the spotlight with room for it; otherwise inside the spotlight. */
function place(rect: Rect, cw: number, ch: number): Placement {
  const vw = window.innerWidth, vh = window.innerHeight
  const right = rect.left + rect.width, bottom = rect.top + rect.height
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2
  const fitsX = (space: number) => space >= cw + GAP + EDGE
  const fitsY = (space: number) => space >= ch + GAP + EDGE
  const vertical = (): Pick<Placement, 'top' | 'arrow'> => {
    const top = clamp(cy - ch / 2, EDGE, vh - ch - EDGE)
    return { top, arrow: clamp(cy - top, 16, ch - 16) }
  }
  const horizontal = (): Pick<Placement, 'left' | 'arrow'> => {
    const left = clamp(cx - cw / 2, EDGE, vw - cw - EDGE)
    return { left, arrow: clamp(cx - left, 16, cw - 16) }
  }
  if (fitsX(vw - right)) return { side: 'right', left: right + GAP, ...vertical() }
  if (fitsX(rect.left)) return { side: 'left', left: rect.left - GAP - cw, ...vertical() }
  if (fitsY(vh - bottom)) return { side: 'bottom', top: bottom + GAP, ...horizontal() }
  if (fitsY(rect.top)) return { side: 'top', top: rect.top - GAP - ch, ...horizontal() }
  return {
    side: 'inside', arrow: 0,
    left: clamp(cx - cw / 2, EDGE, vw - cw - EDGE),
    top: clamp(bottom - ch - 24, EDGE, vh - ch - EDGE),
  }
}

/** `code` spans in step text */
const fmt = (s: string) => s.split('`').map((p, k) => (k % 2 ? <code key={k}>{p}</code> : p))

interface Props {
  onClose: () => void
  /** stops to show instead of the full IDE tour (one stop = a single "Show me" spotlight).
   *  Unlike the full tour, these are shown even when their target isn't on screen: the card sits mid-screen. */
  steps?: TourStep[]
}

export default function Tour({ onClose, steps: only }: Props) {
  const [steps, setSteps] = useState<TourStep[] | null>(null)
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)
  const [pos, setPos] = useState<Placement | null>(null)
  const [anim, setAnim] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)

  // Decide which stops are on screen. Wait two frames so App can open the sidebar first.
  useEffect(() => {
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => {
        const found = only ?? tourSteps.filter(s => measure(s))
        if (found.length) setSteps(found); else onClose()
      })
    })
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    return () => cancelAnimationFrame(id)
  }, []) // eslint-disable-line

  const step = steps?.[i]
  const last = !!steps && i >= steps.length - 1
  const single = !!steps && steps.length === 1

  const update = useCallback(() => { if (step) setRect(measure(step)) }, [step])
  useLayoutEffect(update, [update])
  useEffect(() => {
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [update])

  useLayoutEffect(() => {
    const c = cardRef.current
    if (!c) return
    if (rect) setPos(place(rect, c.offsetWidth, c.offsetHeight))
    else setPos({ side: 'inside', arrow: 0, // nothing to point at: center the card
      top: (window.innerHeight - c.offsetHeight) / 2, left: (window.innerWidth - c.offsetWidth) / 2 })
  }, [rect, i, steps])

  // turn on gliding only after the card is first placed, so it doesn't fly in from the corner
  useEffect(() => {
    if (!pos || anim) return
    const id = requestAnimationFrame(() => setAnim(true))
    return () => cancelAnimationFrame(id)
  }, [pos, anim])

  useEffect(() => { nextRef.current?.focus({ preventScroll: true }) }, [i, steps])

  const next = () => { if (last) onClose(); else setI(x => x + 1) }
  const back = () => setI(x => Math.max(0, x - 1))
  const nav = useRef({ next, back, onClose }); nav.current = { next, back, onClose }

  // View-only: swallow every key before the editor, terminal or app shortcuts see it.
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      const inCard = !!cardRef.current?.contains(e.target as Node)
      if (e.key === 'Escape') nav.current.onClose()
      else if (e.key === 'ArrowRight') nav.current.next()
      else if (e.key === 'ArrowLeft') nav.current.back()
      else if (e.key === 'Enter' && !inCard) nav.current.next()
      else if ((e.key === 'Enter' || e.key === ' ') && inCard) { e.stopImmediatePropagation(); return } // activate focused button
      else if (e.key === 'Tab') {
        // keep focus cycling inside the card
        const btns = Array.from(cardRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
        if (btns.length) {
          const at = btns.indexOf(document.activeElement as HTMLButtonElement)
          btns[(at + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus()
        }
      }
      e.preventDefault(); e.stopImmediatePropagation()
    }
    const block = (e: KeyboardEvent) => {
      if (cardRef.current?.contains(e.target as Node)) return
      e.preventDefault(); e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', keydown, true)
    window.addEventListener('keypress', block, true)
    window.addEventListener('keyup', block, true)
    return () => {
      window.removeEventListener('keydown', keydown, true)
      window.removeEventListener('keypress', block, true)
      window.removeEventListener('keyup', block, true)
    }
  }, [])

  const arrowStyle = !pos ? undefined
    : pos.side === 'left' || pos.side === 'right' ? { top: pos.arrow } : { left: pos.arrow }

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={single ? steps![0].title : 'IDE tour'}>
      <div className="tour-catch" onMouseDown={e => e.preventDefault()} onClick={() => steps && next()} />
      {rect ? <div className="tour-spot" style={rect} /> : <div className="tour-dim" />}
      {step && (
        <div ref={cardRef} className={'tour-card side-' + (pos?.side ?? 'inside') + (anim ? ' anim' : '')}
          style={pos ? { top: pos.top, left: pos.left } : { top: 0, left: 0, visibility: 'hidden' }}
          aria-live="polite">
          {pos && pos.side !== 'inside' && <span className="tour-arrow" style={arrowStyle} />}
          <div className="tour-head">
            <b>{step.title}</b>
            {!single && <span className="tour-count">{i + 1} of {steps!.length}</span>}
          </div>
          <p className="tour-body">{fmt(step.body)}</p>
          <div className="tour-foot">
            {!last && <button className="tour-skip" onClick={onClose}>Skip tour</button>}
            <span className="spacer" />
            {!single && <button className="btn secondary" onClick={back} disabled={i === 0}>Back</button>}
            <button ref={nextRef} className="btn" onClick={next}>{single ? 'Got it' : last ? 'Finish' : 'Next'}</button>
          </div>
        </div>
      )}
    </div>
  )
}
