import { ROAMING } from '../lib/splitMap'
import type { SplitMapRow } from '../lib/types'

interface Props {
  rows: SplitMapRow[]
}

export default function SplitMapPanel({ rows }: Props) {
  return (
    <section className="panel">
      <h2>Crew Split Map</h2>

      {rows.length === 0 ? (
        <p className="empty">Nothing scheduled yet.</p>
      ) : (
        <ol className="split-list">
          {rows.map((row) => (
            <li key={row.timeMin} className={row.isSplit ? 'split-row is-split' : 'split-row'}>
              <span className="split-time">{row.timeLabel}</span>

              <span className="split-groups">
                {row.groups.map((group) => (
                  <span
                    key={group.stage}
                    className={group.stage === ROAMING ? 'group is-roaming' : 'group'}
                  >
                    <span className="group-stage">{group.stage}:</span>{' '}
                    <span className="group-people">{group.people.join(', ')}</span>
                  </span>
                ))}
              </span>

              {/* "Together" only means something when there's more than one
                  person still out there to be together with. */}
              <span className="split-badge">
                {row.isSplit
                  ? 'SPLIT'
                  : row.groups[0] && row.groups[0].people.length > 1
                    ? 'TOGETHER'
                    : ''}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
