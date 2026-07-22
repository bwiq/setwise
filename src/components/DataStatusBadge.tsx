import type { DataStatus } from '../lib/types'

interface Props {
  status: DataStatus
}

/**
 * Says out loud how trustworthy a festival's times are.
 *
 * The optimizer will confidently plan a night out of invented set times, so the
 * provenance has to be visible everywhere the schedule is — otherwise someone
 * shows up at 21:00 for a set that was never announced.
 */
const LABELS: Record<DataStatus, string> = {
  confirmed: 'Official set times',
  'lineup-only': 'Set times not announced',
  sample: 'Demo data',
}

export default function DataStatusBadge({ status }: Props) {
  return <span className={`status-badge status-${status}`}>{LABELS[status]}</span>
}
