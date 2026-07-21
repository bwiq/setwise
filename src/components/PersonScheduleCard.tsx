import { minutesToLabel } from '../lib/time'
import type { PersonSchedule } from '../lib/types'

interface Props {
  schedule: PersonSchedule
}

export default function PersonScheduleCard({ schedule }: Props) {
  return (
    <article className="card">
      <header className="card-header">
        <h3>{schedule.person}</h3>
        <span className="score" title="Sum of rating², minus rushed transitions">
          {schedule.score} pts
        </span>
      </header>

      {schedule.sets.length === 0 ? (
        <p className="empty">No sets fit these ratings.</p>
      ) : (
        <ol className="set-list">
          {schedule.sets.map((set) => (
            <li key={set.id} className="set">
              <span className="set-time">
                {minutesToLabel(set.startMin)}–{minutesToLabel(set.endMin)}
              </span>
              <span className="set-artist">{set.artist}</span>
              <span className="set-stage">@ {set.stage}</span>
            </li>
          ))}
        </ol>
      )}
    </article>
  )
}
