import { useEffect, useMemo, useRef, useState } from 'react'

export interface PickItem { label: string; detail?: string; run: () => void }

export interface QuickState {
  placeholder: string
  items?: PickItem[]           // pick mode
  initial?: string             // input mode when no items
  onSubmit?: (value: string) => void
  onHighlight?: (item: PickItem | null) => void
  onCancel?: () => void
  activeLabel?: string
}

export function QuickInput({ q, close }: { q: QuickState; close: (cancelled: boolean) => void }) {
  const [value, setValue] = useState(q.initial ?? '')
  const [idx, setIdx] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus(); ref.current?.select() }, [])

  const filtered = useMemo(() => {
    if (!q.items) return []
    const v = value.toLowerCase()
    return q.items.filter(i => i.label.toLowerCase().includes(v))
  }, [q.items, value])

  useEffect(() => {
    if (!q.items) return
    const start = q.activeLabel ? q.items.findIndex(i => i.label === q.activeLabel) : 0
    setIdx(Math.max(0, start))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { q.onHighlight?.(filtered[idx] ?? null) }, [idx, filtered]) // eslint-disable-line

  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(true) }
    else if (q.items) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(i => (i + 1) % Math.max(1, filtered.length)) }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(i => (i - 1 + filtered.length) % Math.max(1, filtered.length)) }
      else if (e.key === 'Enter') { e.preventDefault(); const it = filtered[idx]; close(false); it?.run() }
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (value.trim()) { close(false); q.onSubmit?.(value.trim()) }
    }
  }

  return (
    <div className="quick-backdrop" onMouseDown={() => close(true)}>
      <div className="quick" onMouseDown={e => e.stopPropagation()}>
        <input ref={ref} value={value} placeholder={q.placeholder} onChange={e => { setValue(e.target.value); setIdx(0) }} onKeyDown={key} spellCheck={false} />
        {q.items && (
          <div className="quick-list">
            {filtered.map((it, i) => (
              <div key={it.label} className={'quick-item' + (i === idx ? ' sel' : '')}
                onMouseEnter={() => setIdx(i)} onClick={() => { close(false); it.run() }}>
                <span>{it.label}</span>{it.detail && <span className="quick-detail">{it.detail}</span>}
              </div>
            ))}
            {!filtered.length && <div className="quick-item">No results</div>}
          </div>
        )}
      </div>
    </div>
  )
}

export interface MenuEntry { label?: string; shortcut?: string; run?: () => void; sep?: boolean; disabled?: boolean; header?: boolean; current?: boolean }

export function ContextMenu({ x, y, items, close }: { x: number; y: number; items: MenuEntry[]; close: () => void }) {
  useEffect(() => {
    const h = () => close()
    window.addEventListener('mousedown', h)
    window.addEventListener('blur', h)
    return () => { window.removeEventListener('mousedown', h); window.removeEventListener('blur', h) }
  }, [close])
  const left = Math.min(x, window.innerWidth - 230), top = Math.max(4, Math.min(y, window.innerHeight - items.length * 26 - 12))
  return (
    <div className="menu" style={{ left, top }} onMouseDown={e => e.stopPropagation()}>
      {items.map((it, i) => it.sep
        ? <div key={i} className="menu-sep" />
        : it.header
        ? <div key={i} className="menu-header">{it.label}</div>
        : <div key={i} ref={it.current ? el => el?.scrollIntoView({ block: 'nearest' }) : undefined}
            className={'menu-item' + (it.disabled ? ' disabled' : '') + (it.current ? ' current' : '')}
            onClick={() => { if (it.disabled) return; close(); it.run?.() }}>
            <span>{it.label}</span><span className="shortcut">{it.shortcut}</span>
          </div>)}
    </div>
  )
}

export function Modal({ title, onClose, children, footer }: {
  title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-label={title} onMouseDown={e => e.stopPropagation()}>
        <div className="modal-head"><span>{title}</span><button className="tb-btn" onClick={onClose} aria-label="Close">✕</button></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}
