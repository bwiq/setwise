import PersonScheduleCard from './PersonScheduleCard'
import type { PersonSchedule } from '../lib/types'

interface Props {
  schedules: PersonSchedule[]
}

export default function SchedulesPanel({ schedules }: Props) {
  return (
    <section className="panel">
      <h2>Optimized Schedules</h2>
      <div className="card-grid">
        {schedules.map((schedule) => (
          <PersonScheduleCard key={schedule.person} schedule={schedule} />
        ))}
      </div>
    </section>
  )
}
