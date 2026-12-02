import { useEffect, useRef, useState } from 'react'
import { Markdown } from './PageView'
import { Hint, Level, levels, units } from './content/levels'

interface Props {
  level: Level
  index: number
  total: number
  goalState: boolean[]
  done: boolean
  onContinue: () => void
  /** review levels: go on to the next level without finishing this one */
  onSkip: () => void
  /** review levels: the hint for the current step, based on the workspace now */
  getHint: () => Promise<{ goal: number; hint: Hint } | null>
}

export default function Instructions({ level, index, total, goalState, done, onContinue, onSkip, getHint }: Props) {
  const last = index >= total - 1
  const unit = units[level.unit]
  const inUnit = levels.filter(l => l.unit === level.unit)
  const pos = inUnit.findIndex(l => l.id === level.id)
  const unitEnd = !last && levels[index + 1]?.unit !== level.unit
  const next = units[level.unit + 1]
  const scroller = useRef<HTMLDivElement>(null)

  // Review hints: the first click shows the hint, a second click adds a link to the lesson that taught it.
  const [hint, setHint] = useState<{ goal: number; hint: Hint; step: 1 | 2 } | null>(null)
  /** a lesson opened from a hint, shown in place of the review until "Back" */
  const [peek, setPeek] = useState<Level | null>(null)
  useEffect(() => { scroller.current?.scrollTo(0, 0); setHint(null); setPeek(null) }, [index])
  // once the step a hint was about is done, the hint is stale
  useEffect(() => { if (hint && goalState[hint.goal]) setHint(null) }, [goalState]) // eslint-disable-line

  const askHint = async () => {
    const h = await getHint()
    if (!h) { setHint(null); return }
    setHint(prev => ({ ...h, step: prev && prev.goal === h.goal && prev.hint.text === h.hint.text ? 2 : 1 }))
  }

  if (peek) {
    const back = <div className="page"><button className="btn secondary" onClick={() => setPeek(null)}>← Back to the review</button></div>
    return (
      <div className="page-scroll" ref={scroller}>
        {back}
        <div className="page unit-eyebrow">From level {levels.indexOf(peek)}: {peek.title}</div>
        <Markdown body={peek.body} />
        {back}
      </div>
    )
  }

  /** the step being worked on: the first one not done */
  const current = goalState.findIndex(g => !g)

  return (
    <div className="page-scroll" ref={scroller}>
      <div className="page unit-eyebrow">
        Unit {level.unit + 1}: {unit.title}<span className="unit-step"> · {level.review ? 'review' : `level ${pos + 1} of ${inUnit.length}`}</span>
      </div>
      <Markdown body={level.body} />
      <div className="page goals">
        {level.review ? (
          <ol className="steps">
            {level.goals.map((g, i) => {
              const state = goalState[i] ? 'done' : i === current ? 'current' : 'todo'
              const lesson = hint?.goal === i && hint.step === 2 ? levels.find(l => l.id === hint.hint.lesson) : undefined
              return (
                <li key={g.label} className={'step ' + state}>
                  <div className="step-row">
                    <span className="step-num">{state === 'done' ? '✓' : i + 1}</span>
                    <span className="step-label">{g.label}</span>
                    {state === 'current' && g.hint && (
                      <button className="btn secondary step-hint-btn" onClick={askHint}>💡 {hint?.goal === i ? 'More help' : 'Hint'}</button>
                    )}
                  </div>
                  {hint?.goal === i && state === 'current' && <p className="hint-text">{hint.hint.text}</p>}
                  {lesson && state === 'current' && (
                    <p className="hint-text">
                      Still stuck? <a href="#" onClick={e => { e.preventDefault(); setPeek(lesson) }}>Look back at level {levels.indexOf(lesson)}: {lesson.title}</a>. Your work here stays as it is.
                    </p>
                  )}
                </li>
              )
            })}
          </ol>
        ) : level.goals.length > 0 && <>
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
            <b>{last ? 'You finished every level!' : level.review ? 'Review complete!' : unitEnd ? `Unit ${level.unit + 1} complete!` : level.goals.length ? 'Level complete!' : 'Ready when you are.'}</b>
            {unitEnd && next && <> Up next: <b>Unit {level.unit + 2}: {next.title}</b>.</>}
            {!last && <> Type <code>continue</code> (or <code>c</code>) in the terminal, or use the button.</>}
            {!last && <div><button className="btn" onClick={onContinue}>{unitEnd ? `Start unit ${level.unit + 2}` : `Continue to level ${index + 1}`} →</button></div>}
          </div>
        ) : level.review ? (
          <div className="goal-banner">
            Each step ticks off by itself when it's done. When all {level.goals.length} are done, type <code>continue</code> (or <code>c</code>) in the terminal.
            {!last && <div><button className="btn secondary" onClick={onSkip}>Skip review →</button></div>}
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
