import { useEffect, useRef, useState } from 'react'
import { Markdown } from './PageView'
import { Hint, Level, levels, units } from './content/levels'
import { TASK_STYLE } from './reviewStyle'

interface Props {
  level: Level
  index: number
  total: number
  goalState: boolean[]
  done: boolean
  onContinue: () => void
  /** review levels: the picked project, or null while the picker shows */
  project: string | null
  onPickProject: (id: string) => void
  onSkip: () => void
  getHint: () => Promise<{ goal: number; hint: Hint } | null>
}

export default function Instructions({ level, index, total, goalState, done, onContinue, project, onPickProject, onSkip, getHint }: Props) {
  const last = index >= total - 1
  const unit = units[level.unit]
  const inUnit = levels.filter(l => l.unit === level.unit)
  const pos = inUnit.findIndex(l => l.id === level.id)
  const unitEnd = !last && levels[index + 1]?.unit !== level.unit
  const next = units[level.unit + 1]
  const scroller = useRef<HTMLDivElement>(null)
  const review = level.review
  const theme = review?.find(t => t.id === project)

  // Hint button: first click shows the hint, second click offers the lesson that taught it.
  const [hint, setHint] = useState<{ goal: number; hint: Hint; step: 1 | 2 } | null>(null)
  /** a lesson opened from a hint, shown in place of the review until "Back" */
  const [peek, setPeek] = useState<Level | null>(null)
  useEffect(() => { scroller.current?.scrollTo(0, 0); setHint(null); setPeek(null) }, [index, project])
  // once the goal a hint was about is met, the hint is stale
  useEffect(() => { if (hint && goalState[hint.goal]) setHint(null) }, [goalState]) // eslint-disable-line

  const askHint = async () => {
    const h = await getHint()
    if (!h) { setHint(null); return }
    setHint(prev => ({ ...h, step: prev && prev.goal === h.goal && prev.hint.text === h.hint.text ? 2 : 1 }))
  }

  if (peek) {
    return (
      <div className="page-scroll" ref={scroller}>
        <div className="page"><button className="btn secondary" onClick={() => setPeek(null)}>← Back to the review</button></div>
        <div className="page unit-eyebrow">From level {levels.indexOf(peek)}: {peek.title}</div>
        <Markdown body={peek.body} />
        <div className="page"><button className="btn secondary" onClick={() => setPeek(null)}>← Back to the review</button></div>
      </div>
    )
  }

  const hidden = review && TASK_STYLE === 'story-hidden'
  const body = theme && TASK_STYLE === 'checklist'
    ? `# ${level.title}: ${theme.name}\n\nDo each task below. There are no commands to copy. Stuck? Use the **Hint** button.`
    : level.body
  const left = goalState.filter(g => !g).length

  return (
    <div className="page-scroll" ref={scroller}>
      <div className="page unit-eyebrow">
        Unit {level.unit + 1}: {unit.title}<span className="unit-step"> · {review ? 'review' : `level ${pos + 1} of ${inUnit.length}`}</span>
      </div>
      <Markdown body={body} />

      {review && !theme && (
        <div className="page">
          <div className="project-cards">
            {review.map(t => (
              <button key={t.id} className="project-card" onClick={() => onPickProject(t.id)}>
                <b>{t.name}</b><span>{t.blurb}</span>
              </button>
            ))}
          </div>
          <p className="project-note">Same Git skills either way. You can come back and try the other one.</p>
          <button className="btn secondary" onClick={onSkip}>Skip review →</button>
        </div>
      )}

      {(!review || theme) && <div className="page goals">
        {level.goals.length > 0 && <>
          <h2>{review ? 'Tasks' : 'Goals'}</h2>
          <ul className="goal-list">
            {level.goals.map((g, i) => (hidden && !goalState[i]) ? null : (
              <li key={g.label} className={goalState[i] ? 'met' : ''}>
                <span className="goal-check">{goalState[i] ? '✓' : '○'}</span>{g.label}
              </li>
            ))}
            {hidden && left > 0 && (
              <li className="goal-hidden"><span className="goal-check">○</span>{left} more task{left === 1 ? '' : 's'}. Read the story above to work out what's next.</li>
            )}
          </ul>
        </>}

        {review && !done && (
          <div className="hint-box">
            <button className="btn secondary" onClick={askHint}>💡 {hint ? 'Another hint' : 'Hint'}</button>
            {hint && <p className="hint-text">{hint.hint.text}</p>}
            {hint?.step === 2 && (() => {
              const lesson = levels.find(l => l.id === hint.hint.lesson)
              return lesson && <p className="hint-text">Still stuck? <a href="#" onClick={e => { e.preventDefault(); setPeek(lesson) }}>Look back at level {levels.indexOf(lesson)}: {lesson.title}</a>. Your work here stays as it is.</p>
            })()}
          </div>
        )}

        {done ? (
          <div className="goal-banner ok">
            <b>{last ? 'You finished every level!' : review ? 'Review complete!' : unitEnd ? `Unit ${level.unit + 1} complete!` : level.goals.length ? 'Level complete!' : 'Ready when you are.'}</b>
            {unitEnd && next && <> Up next: <b>Unit {level.unit + 2}: {next.title}</b>.</>}
            {!last && <> Type <code>continue</code> (or <code>c</code>) in the terminal, or use the button.</>}
            {!last && <div><button className="btn" onClick={onContinue}>{unitEnd ? `Start unit ${level.unit + 2}` : `Continue to level ${index + 1}`} →</button></div>}
          </div>
        ) : review ? (
          <div className="goal-banner">
            When you're done, type <code>continue</code> (or <code>c</code>) in the terminal.
            {!last && <div><button className="btn secondary" onClick={onSkip}>Skip review →</button></div>}
          </div>
        ) : (
          <div className="goal-banner">
            When you've done this, type <code>continue</code> (or <code>c</code>) in the terminal.
            You can also skip to any level from the menu at the top.
          </div>
        )}
      </div>}
    </div>
  )
}
