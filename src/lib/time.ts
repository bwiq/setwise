import type { RawSet, ScheduleSet } from './types'

/** Minutes in a day. */
const DAY = 1440

/**
 * Anything earlier than 06:00 is treated as "late night of the same festival
 * day" rather than early morning of the next one.
 */
const NIGHT_CUTOFF = 6 * 60

/** Parse a strict 24-hour "HH:MM" string into minutes-of-day (0–1439). */
export function parseTimeToMinutes(hhmm: string): number {
  const parts = hhmm.split(':')
  if (parts.length !== 2) {
    throw new Error(`Invalid time "${hhmm}" — expected "HH:MM"`)
  }

  const hours = Number(parts[0])
  const minutes = Number(parts[1])

  if (!Number.isInteger(hours) || hours < 0 || hours > 23) {
    throw new Error(`Invalid hour in time "${hhmm}"`)
  }
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 59) {
    throw new Error(`Invalid minute in time "${hhmm}"`)
  }

  return hours * 60 + minutes
}

/**
 * Parse a time and push it onto the festival-night timeline: a 01:00 set
 * becomes minute 1500, so it sorts after a 23:00 set rather than before it.
 */
export function toAbsoluteMinutes(hhmm: string): number {
  const minutes = parseTimeToMinutes(hhmm)
  return minutes < NIGHT_CUTOFF ? minutes + DAY : minutes
}

/**
 * Convert a raw lineup entry into a `ScheduleSet` with absolute times.
 *
 * The `endMin <= startMin` correction covers both awkward cases in one line:
 * a set that runs past midnight (23:00→01:00) and a set that straddles the
 * 06:00 cutoff (05:30→06:30, where only the start gets the +1440 offset).
 */
export function normalizeSet(raw: RawSet): ScheduleSet {
  const startMin = toAbsoluteMinutes(raw.start)
  let endMin = toAbsoluteMinutes(raw.end)

  if (endMin <= startMin) endMin += DAY

  return {
    id: `${raw.artist}__${raw.stage}__${raw.start}`,
    artist: raw.artist,
    stage: raw.stage,
    start: raw.start,
    end: raw.end,
    startMin,
    endMin,
  }
}

/** Render an absolute minute value back to a "HH:MM" label. */
export function minutesToLabel(min: number): string {
  const wrapped = ((min % DAY) + DAY) % DAY
  const hours = Math.floor(wrapped / 60)
  const minutes = wrapped % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/** Normalize a whole lineup and sort it chronologically. */
export function normalizeLineup(raw: RawSet[]): ScheduleSet[] {
  return raw.map(normalizeSet).sort((a, b) => a.startMin - b.startMin)
}
