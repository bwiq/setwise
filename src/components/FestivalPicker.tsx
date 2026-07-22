import { useState } from 'react'

import DataStatusBadge from './DataStatusBadge'
import type { Festival, FestivalDay } from '../lib/types'

interface Props {
  festivals: Festival[]
  onSelect: (festival: Festival, day: FestivalDay) => void
}

/**
 * The welcome screen: pick a festival, then pick a day.
 *
 * A day is the unit the resolver plans, so the picker's job is to hand back a
 * `(festival, day)` pair. Single-day festivals skip straight past the second
 * step rather than making you click a lone button.
 */
export default function FestivalPicker({ festivals, onSelect }: Props) {
  const [chosen, setChosen] = useState<Festival | null>(null)

  function pickFestival(festival: Festival) {
    if (festival.days.length === 1) {
      onSelect(festival, festival.days[0])
      return
    }
    setChosen(festival)
  }

  return (
    <div className="picker">
      <header className="picker-header">
        <h1>
          Setwise <span aria-hidden="true">🔊</span>
        </h1>
        <p className="tagline">Never miss a must-see set again.</p>
      </header>

      {chosen === null ? (
        <section className="picker-step">
          <h2>Which festival?</h2>

          <ul className="festival-grid">
            {festivals.map((festival) => (
              <li key={festival.id}>
                <button
                  type="button"
                  className="festival-card"
                  onClick={() => pickFestival(festival)}
                >
                  <span className="festival-emoji" aria-hidden="true">
                    {festival.emoji}
                  </span>
                  <span className="festival-name">
                    {festival.name} {festival.year}
                  </span>
                  <span className="festival-dates">{festival.dateRange}</span>
                  <span className="festival-location">{festival.location}</span>
                  <span className="festival-blurb">{festival.blurb}</span>
                  <span className="festival-meta">
                    <DataStatusBadge status={festival.dataStatus} />
                    <span className="festival-days-count">
                      {festival.days.length === 1
                        ? '1 day'
                        : `${festival.days.length} days`}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <p className="picker-hint">
            Somewhere missing? Drop a JSON file in <code>src/data/festivals/</code> and
            add it to the registry — see the README.
          </p>
        </section>
      ) : (
        <section className="picker-step">
          <button type="button" className="link-button" onClick={() => setChosen(null)}>
            ← All festivals
          </button>

          <h2>
            {chosen.name} {chosen.year} — which day?
          </h2>
          <p className="picker-note">{chosen.dataNote}</p>

          <ul className="day-grid">
            {chosen.days.map((day) => (
              <li key={day.id}>
                <button
                  type="button"
                  className="day-card"
                  onClick={() => onSelect(chosen, day)}
                >
                  <span className="day-label">{day.label}</span>
                  <span className="day-date">{formatDate(day.date)}</span>
                  <span className="day-count">{describeDay(day)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/**
 * The one-line summary under a day card.
 *
 * A day with a roster but no lineup is one whose set times haven't dropped yet.
 * It's still worth opening to see who's playing, so name that state instead of
 * letting the card read as empty.
 */
function describeDay(day: FestivalDay): string {
  if (day.lineup.length > 0) {
    return day.lineup.length === 1 ? '1 set' : `${day.lineup.length} sets`
  }

  const announced = day.roster?.length ?? 0
  if (announced > 0) {
    return announced === 1 ? '1 artist — times TBA' : `${announced} artists — times TBA`
  }

  return 'Nothing announced yet'
}

/** "2026-11-13" → "Fri, Nov 13". Parsed as local time, not UTC, so the day doesn't slip. */
function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return iso

  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}
