import DataStatusBadge from './DataStatusBadge'
import type { Festival, FestivalDay } from '../lib/types'

interface Props {
  festival: Festival
  day: FestivalDay
  onChangeFestival: () => void
  onSelectDay: (day: FestivalDay) => void
}

export default function Header({ festival, day, onChangeFestival, onSelectDay }: Props) {
  return (
    <header className="header">
      <div className="header-top">
        <h1>
          Setwise <span aria-hidden="true">🔊</span>
        </h1>
        <button type="button" className="link-button" onClick={onChangeFestival}>
          ← Change festival
        </button>
      </div>

      <p className="header-festival">
        <span className="header-emoji" aria-hidden="true">
          {festival.emoji}
        </span>
        <strong>
          {festival.name} {festival.year}
        </strong>
        <span className="muted"> · {day.label}</span>
      </p>

      <p className="header-meta">
        <DataStatusBadge status={festival.dataStatus} />
        <span className="header-location">{festival.location}</span>
      </p>

      {/* Each day is planned on its own, so switching days swaps the whole
          resolver input — hence tabs rather than anything cleverer. */}
      {festival.days.length > 1 && (
        <nav className="day-tabs" aria-label="Festival day">
          {festival.days.map((option) => (
            <button
              key={option.id}
              type="button"
              className={option.id === day.id ? 'day-tab is-active' : 'day-tab'}
              aria-current={option.id === day.id ? 'page' : undefined}
              onClick={() => onSelectDay(option)}
            >
              {option.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  )
}
