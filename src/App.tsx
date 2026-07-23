import { useEffect, useMemo, useState } from 'react'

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
import { getMeta, loadFestivals, runSeed, setMeta } from './storage'
import type { LastSelection, SeedEvent } from './storage'

import './styles/app.css'

/** Seed outcomes worth telling the user about; the rest are silent housekeeping. */
type Notice = Extract<SeedEvent, { kind: 'facts-updated-prefs-kept' | 'update-pending' }>

function announceable(event: SeedEvent): event is Notice {
  return event.kind === 'facts-updated-prefs-kept' || event.kind === 'update-pending'
}

export default function App() {
  // `null` festivals means storage hasn't loaded yet — that's the loading gate.
  const [festivals, setFestivals] = useState<Festival[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [selection, setSelection] = useState<FestivalSelection | null>(null)
  const [notices, setNotices] = useState<Notice[]>([])

  // First launch: reconcile the bundled registry with what's on device, then
  // read everything back from storage. The database — not `FESTIVALS` — is the
  // source of truth from here on, so edited and imported festivals show up too.
  useEffect(() => {
    let cancelled = false

    ;(async () => {
      const events = await runSeed(FESTIVALS)
      const stored = await loadFestivals()
      const last = await getMeta<LastSelection>('lastSelection')
      if (cancelled) return

      setFestivals(stored)
      setNotices(events.filter(announceable))

      // Restore the last-opened day, but only if it still exists.
      if (
        last &&
        stored.some((f) => f.id === last.festivalId && f.days.some((d) => d.id === last.dayId))
      ) {
        setSelection(last)
      }
    })().catch((error) => {
      console.error('[Setwise] storage failed to load', error)
      if (!cancelled) setLoadFailed(true)
    })

    return () => {
      cancelled = true
    }
  }, [])

  // Remember where the user was, so a relaunch lands back on the same day.
  useEffect(() => {
    if (selection) void setMeta<LastSelection>('lastSelection', selection)
  }, [selection])

  // Resolve the id-based selection against the live festival list every render,
  // so an edited festival is never read through a stale object reference.
  const selected = useMemo(() => {
    if (!festivals || !selection) return null
    const festival = festivals.find((f) => f.id === selection.festivalId)
    const day = festival?.days.find((d) => d.id === selection.dayId)
    return festival && day ? { festival, day } : null
  }, [festivals, selection])

  const result = useMemo(() => {
    if (!selected) return null

    const { festival, day } = selected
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
  }, [selected])

  if (loadFailed) {
    return (
      <div className="app">
        <section className="panel warnings">
          <h2>Couldn't open on-device storage</h2>
          <p>
            Setwise saves your festivals in this browser's database, which isn't available right
            now — private browsing can block it. Reopen in a normal window and try again.
          </p>
        </section>
      </div>
    )
  }

  if (festivals === null) {
    return (
      <div className="app loading">
        <p className="empty">Loading your festivals…</p>
      </div>
    )
  }

  if (!selected) {
    return (
      <FestivalPicker
        festivals={festivals}
        onSelect={(festival: Festival, day: FestivalDay) =>
          setSelection({ festivalId: festival.id, dayId: day.id })
        }
      />
    )
  }

  const { festival, day } = selected

  return (
    <div className="app">
      <Header
        festival={festival}
        day={day}
        onChangeFestival={() => setSelection(null)}
        onSelectDay={(nextDay) => setSelection({ festivalId: festival.id, dayId: nextDay.id })}
      />

      {notices.map((notice) => (
        <section key={notice.festivalId} className="panel data-note">
          <p>
            {notice.kind === 'facts-updated-prefs-kept'
              ? `${notice.name} was updated with new official data — your ratings were kept.`
              : `${notice.name} has an official update available.`}
          </p>
        </section>
      ))}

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
                Set times aren't out for {day.label} yet, so there's nothing to clash. They'll
                appear here — with conflicts, schedules and the split map — once the schedule is
                published.
              </p>
            </>
          ) : (
            <p className="empty">Nothing announced for {day.label} yet.</p>
          )}
        </section>
      ) : (
        <>
          {result && result.warnings.length > 0 && (
            <section className="panel warnings">
              <h2>Heads up</h2>
              <ul>
                {result.warnings.map((warning, index) => (
                  // Index-suffixed: two identical warning strings would otherwise
                  // collide on the key.
                  <li key={`${warning}-${index}`}>{warning}</li>
                ))}
              </ul>
            </section>
          )}

          {result && (
            <>
              <ConflictsPanel conflicts={result.conflicts} />
              <SchedulesPanel schedules={result.schedules} />
              <SplitMapPanel rows={result.splitMap} />
            </>
          )}
        </>
      )}

      <footer className="footer">Your festivals are saved on this device.</footer>
    </div>
  )
}
