import { useEffect, useRef } from 'react'
import { Markdown } from './PageView'
import { Level, levels, units } from './content/levels'

interface Props {
  level: Level
  index: number
  total: number
  goalState: boolean[]
  done: boolean
  onContinue: () => void
}

export default function Instructions({ level, index, total, goalState, done, onContinue }: Props) {
  const last = index >= total - 1
  const unit = units[level.unit]
  const inUnit = levels.filter(l => l.unit === level.unit)
  const pos = inUnit.findIndex(l => l.id === level.id)
  const unitEnd = !last && levels[index + 1]?.unit !== level.unit
  const next = units[level.unit + 1]
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => { scroller.current?.scrollTo(0, 0) }, [index])
  return (
    <div className="page-scroll" ref={scroller}>
      <div className="page unit-eyebrow">
        Unit {level.unit + 1}: {unit.title}<span className="unit-step"> · level {pos + 1} of {inUnit.length}</span>
      </div>
      <Markdown body={level.body} />
      <div className="page goals">
        {level.goals.length > 0 && <>
          <h2>Goals</h2>
          <ul className="goal-list">
            {level.goals.map((g, i) => (
              <li key={g.label} className={goalState[i] ? 'met' : ''}>
                <span className="goal-check">{goalState[i] ? '✓' : '○'}</span>{g.label}
              </li>
            ))}
          </ul>
        </>}
        {done ? (
          <div className="goal-banner ok">
            <b>{last ? 'You finished every level!' : unitEnd ? `Unit ${level.unit + 1} complete!` : level.goals.length ? 'Level complete!' : 'Ready when you are.'}</b>
            {unitEnd && next && <> Up next: <b>Unit {level.unit + 2}: {next.title}</b>.</>}
            {!last && <> Type <code>continue</code> (or <code>c</code>) in the terminal, or use the button.</>}
            {!last && <div><button className="btn" onClick={onContinue}>{unitEnd ? `Start unit ${level.unit + 2}` : `Continue to level ${index + 1}`} →</button></div>}
          </div>
        ) : (
          <div className="goal-banner">
            When you've done this, type <code>continue</code> (or <code>c</code>) in the terminal.
            You can also skip to any level from the menu at the top.
          </div>
        )}
      </div>
    </div>
  )
}
