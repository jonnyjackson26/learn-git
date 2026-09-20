import { Markdown } from './PageView'
import { Level } from './content/levels'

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
  return (
    <div className="page-scroll">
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
            <b>{last ? 'You finished every level!' : level.goals.length ? 'Level complete!' : 'Ready when you are.'}</b>
            {!last && <> Type <code>continue</code> (or <code>c</code>) in the terminal, or use the button.</>}
            {!last && <div><button className="btn" onClick={onContinue}>Continue to level {index + 1} →</button></div>}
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
