/**
 * Shared domain types for Conflict Clasher.
 *
 * Everything in `src/lib` is pure TypeScript — no React, no DOM — so the
 * scheduling logic can be reasoned about (and later tested) on its own.
 */

export type Stage = string
export type PersonName = string
export type ArtistName = string

/** One entry in `lineup.json`, exactly as authored — times are raw "HH:MM". */
export interface RawSet {
  artist: ArtistName
  stage: Stage
  /** 24-hour wall clock, e.g. "22:00" */
  start: string
  /** 24-hour wall clock, e.g. "23:15" */
  end: string
}

/**
 * A lineup set after time parsing. `startMin`/`endMin` are minutes measured
 * from midnight *at the start of the festival day*, so sets running past
 * midnight carry a +1440 offset and stay comparable with evening sets.
 */
export interface ScheduleSet {
  /** Stable unique key: `artist__stage__start`. */
  id: string
  artist: ArtistName
  stage: Stage
  /** Original "HH:MM" label, kept for display. */
  start: string
  end: string
  startMin: number
  /** Always strictly greater than `startMin`. */
  endMin: number
}

/**
 * Stage-to-stage walk times in minutes. The matrix may be sparse and is
 * treated as symmetric; missing pairs fall back to a 10-minute default.
 */
export type WalkTimes = Record<Stage, Record<Stage, number>>

/** Per-person artist ratings, 1–5. Only artists present here are considered. */
export type CrewPrefs = Record<PersonName, Record<ArtistName, number>>

/** A pair of sets whose times overlap, and by how much. */
export interface Conflict {
  a: ScheduleSet
  b: ScheduleSet
  overlapMinutes: number
}

/** The winning non-overlapping set selection for one person. */
export interface PersonSchedule {
  person: PersonName
  /** Chosen sets, sorted by `startMin` ascending. */
  sets: ScheduleSet[]
  score: number
}

/** Everyone standing at one stage at a given moment. */
export interface SplitMapEntry {
  stage: Stage
  people: PersonName[]
}

/** A single row of the crew split map: one instant in the night. */
export interface SplitMapRow {
  timeMin: number
  timeLabel: string
  /** One entry per distinct stage currently occupied by someone. */
  groups: SplitMapEntry[]
  /** True when the crew is spread across more than one stage. */
  isSplit: boolean
}
