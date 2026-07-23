/**
 * Shared domain types for Setwise.
 *
 * Everything in `src/lib` is pure TypeScript — no React, no DOM — so the
 * scheduling logic can be reasoned about (and later tested) on its own.
 */

export type Stage = string
export type PersonName = string
export type ArtistName = string

/** One entry in a festival's lineup, exactly as authored — times are raw "HH:MM". */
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

/**
 * How much of a festival's data is real.
 *
 * The resolver happily optimizes made-up set times, so the honest thing is to
 * carry the provenance alongside the data and say so in the UI. Planning a
 * night around invented times is worse than having no plan at all.
 */
export type DataStatus =
  /** Lineup and set times are the published, official ones. */
  | 'confirmed'
  /** Real artists on the bill, but set times are guesses until the schedule drops. */
  | 'lineup-only'
  /** Entirely illustrative — a sample festival, not a real one. */
  | 'sample'

/**
 * One day of a festival: the unit the resolver actually works on.
 *
 * Conflicts, schedules and the split map are only meaningful *within* a single
 * day — you cannot skip from a Friday set to a Saturday one — so a day is the
 * thing you select and the thing the engine is handed.
 */
export interface FestivalDay {
  /** Unique within its festival, e.g. `"fri"`. */
  id: string
  /** Shown on the day card, e.g. `"Friday"`. */
  label: string
  /** ISO date, e.g. `"2026-11-13"`. */
  date: string
  /** That day's sets, in any order — they get sorted on normalization. */
  lineup: RawSet[]
  /**
   * Who is playing this day, for festivals that have announced a daily lineup
   * but not a schedule.
   *
   * Nothing can be resolved from a roster — there are no times to clash — so
   * it exists purely to be displayed until real set times land in `lineup`.
   */
  roster?: ArtistName[]
}

/**
 * Everything needed to plan one festival, as authored in
 * `src/data/festivals/<slug>.json`.
 *
 * Walk times and crew ratings live at the festival level because they hold for
 * the whole weekend: the map doesn't change overnight, and rating an artist a 5
 * means the same thing whichever day they play.
 */
export interface Festival {
  /** Slug, unique across the registry, e.g. `"edc-orlando-2026"`. */
  id: string
  name: string
  year: number
  /** Venue and city, e.g. `"Tinker Field — Orlando, FL"`. */
  location: string
  /** Human-readable run of dates, e.g. `"November 13–15, 2026"`. */
  dateRange: string
  /** One line of flavour for the picker card. */
  blurb: string
  /** Emoji shown on the picker card. */
  emoji: string
  dataStatus: DataStatus
  /** Where the data came from, and what is still missing. Always shown. */
  dataNote: string
  /** Every stage on site, including any with no sets authored yet. */
  stages: Stage[]
  walkTimes: WalkTimes
  crewPrefs: CrewPrefs
  days: FestivalDay[]
}

/**
 * Which festival and day are being planned — the app's whole navigation state.
 *
 * Stored as ids, not object references, so that when an edit produces a fresh
 * festival object the selection still points at the live copy rather than a
 * stale snapshot. The app resolves the ids against the loaded festivals on each
 * render.
 */
export interface FestivalSelection {
  festivalId: string
  dayId: string
}
