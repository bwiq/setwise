import type { Conflict } from '../lib/types'

interface Props {
  conflicts: Conflict[]
}

export default function ConflictsPanel({ conflicts }: Props) {
  return (
    <section className="panel">
      <h2>Conflicts in Lineup</h2>

      {conflicts.length === 0 ? (
        <p className="empty">No conflicts — smooth sailing.</p>
      ) : (
        <ul className="conflict-list">
          {conflicts.map((conflict) => (
            <li key={`${conflict.a.id}::${conflict.b.id}`} className="conflict">
              <span className="conflict-pair">
                <strong>{conflict.a.artist}</strong>{' '}
                <span className="muted">({conflict.a.stage})</span>
                <span className="vs"> vs </span>
                <strong>{conflict.b.artist}</strong>{' '}
                <span className="muted">({conflict.b.stage})</span>
              </span>
              <span className="overlap">{conflict.overlapMinutes} min</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
