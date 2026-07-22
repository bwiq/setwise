import { useMemo, useState } from 'react'

import ConflictsPanel from './components/ConflictsPanel'
import FestivalPicker from './components/FestivalPicker'
import Header from './components/Header'
import SchedulesPanel from './components/SchedulesPanel'
import SplitMapPanel from './components/SplitMapPanel'

import { findConflicts } from './lib/conflicts'
import { optimizeCrew } from './lib/optimizer'
import { buildSplitMap } from './lib/splitMap'
import { normalizeLineup } from './lib/time'
import { warnAboutData } from './lib/validate'
import type { Festival, FestivalDay, FestivalSelection } from './lib/types'

import { FESTIVALS } from './data/festivals'

import './styles/app.css'

export default function App() {
  // Null means "nothing picked yet" — that is the welcome screen.
  const [selection, setSelection] = useState<FestivalSelection | null>(null)

  const result = useMemo(() => {
    if (!selection) return null

    const { festival, day } = selection
    const lineup = normalizeLineup(day.lineup)
    const schedules = optimizeCrew(lineup, festival.crewPrefs, festival.walkTimes)

    // Ratings are festival-wide but the resolver only ever sees one day, so
    // spelling has to be checked against the whole weekend. Validate per-day
    // and every Saturday artist looks like a typo on the Friday view.
    const wholeFestival = normalizeLineup(festival.days.flatMap((each) => each.lineup))

    return {
      conflicts: findConflicts(lineup),
      schedules,
      splitMap: buildSplitMap(schedules),
      warnings: warnAboutData(wholeFestival, festival.crewPrefs, festival.walkTimes),
    }
  }, [selection])

  if (!selection || !result) {
    return (
      <FestivalPicker
        festivals={FESTIVALS}
        onSelect={(festival: Festival, day: FestivalDay) =>
          setSelection({ festival, day })
        }
      />
    )
  }

  const { festival, day } = selection

  return (
    <div className="app">
      <Header
        festival={festival}
        day={day}
        onChangeFestival={() => setSelection(null)}
        onSelectDay={(nextDay) => setSelection({ festival, day: nextDay })}
      />

      {/* Provenance sits above the results, not below them — by the time you've
          scrolled to a schedule you've already started believing it. Shown even
          for confirmed festivals, where it carries the smaller caveats. */}
      <section
        className={
          festival.dataStatus === 'confirmed' ? 'panel data-note is-confirmed' : 'panel data-note'
        }
      >
        <h2>About this data</h2>
        <p>{festival.dataNote}</p>
      </section>

      {day.lineup.length === 0 ? (
        <section className="panel">
          <h2>Playing {day.label}</h2>

          {day.roster && day.roster.length > 0 ? (
            <>
              <ul className="roster">
                {day.roster.map((artist) => (
                  <li key={artist} className="roster-artist">
                    {artist}
                  </li>
                ))}
              </ul>
              <p className="empty roster-footnote">
                Set times aren't out yet, so there's nothing to clash. Once they drop,
                add them to <code>days</code> → <code>{day.id}</code> →{' '}
                <code>lineup</code> in{' '}
                <code>src/data/festivals/{festival.id}.json</code> and the conflicts,
                schedules and split map switch on.
              </p>
            </>
          ) : (
            <p className="empty">
              No sets or lineup added for {day.label} yet. Add them to{' '}
              <code>src/data/festivals/{festival.id}.json</code> and they'll show up here.
            </p>
          )}
        </section>
      ) : (
        <>
          {result.warnings.length > 0 && (
            <section className="panel warnings">
              <h2>Heads up</h2>
              <ul>
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </section>
          )}

          <ConflictsPanel conflicts={result.conflicts} />
          <SchedulesPanel schedules={result.schedules} />
          <SplitMapPanel rows={result.splitMap} />
        </>
      )}

      <footer className="footer">
        Edit <code>src/data/festivals/*.json</code> to plan your own night.
      </footer>
    </div>
  )
}
