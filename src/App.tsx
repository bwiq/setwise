import { useMemo } from 'react'

import ConflictsPanel from './components/ConflictsPanel'
import Header from './components/Header'
import SchedulesPanel from './components/SchedulesPanel'
import SplitMapPanel from './components/SplitMapPanel'

import { findConflicts } from './lib/conflicts'
import { optimizeCrew } from './lib/optimizer'
import { buildSplitMap } from './lib/splitMap'
import { normalizeLineup } from './lib/time'
import { warnAboutData } from './lib/validate'
import type { CrewPrefs, RawSet, WalkTimes } from './lib/types'

import rawLineup from './data/lineup.json'
import rawWalkTimes from './data/walk_times.json'
import rawCrewPrefs from './data/crew_prefs.json'

import './styles/app.css'

// The JSON files are the app's only inputs — swap them out and everything
// downstream recomputes. Typed once here so `lib/` never sees raw JSON.
const lineupData = rawLineup as RawSet[]
const walkTimesData = rawWalkTimes as WalkTimes
const crewPrefsData = rawCrewPrefs as CrewPrefs

export default function App() {
  const { conflicts, schedules, splitMap, warnings } = useMemo(() => {
    const lineup = normalizeLineup(lineupData)
    const schedules = optimizeCrew(lineup, crewPrefsData, walkTimesData)

    return {
      conflicts: findConflicts(lineup),
      schedules,
      splitMap: buildSplitMap(schedules),
      warnings: warnAboutData(lineup, crewPrefsData, walkTimesData),
    }
  }, [])

  return (
    <div className="app">
      <Header />

      {warnings.length > 0 && (
        <section className="panel warnings">
          <h2>Heads up</h2>
          <ul>
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </section>
      )}

      <ConflictsPanel conflicts={conflicts} />
      <SchedulesPanel schedules={schedules} />
      <SplitMapPanel rows={splitMap} />

      <footer className="footer">
        Edit <code>src/data/*.json</code> to plan your own night.
      </footer>
    </div>
  )
}
