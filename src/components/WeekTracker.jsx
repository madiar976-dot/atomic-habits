import { Check } from 'lucide-react'
import { WEEKDAYS, formatDay, lastDays, weekdayIndex } from '../lib/dates.js'

const LABELS = { full: 'выполнено', mini: 'мини-версия' }

export default function WeekTracker({ habit, today }) {
  return (
    <ol className="flex gap-1.5" aria-label="Последние 7 дней">
      {lastDays(today, 7).map((day) => {
        const status = habit.log[day]
        const isToday = day === today
        const before = day < habit.createdAt && !status
        const text = `${formatDay(day)}: ${
          LABELS[status] ?? (before ? 'привычки ещё не было' : isToday ? 'ещё не отмечено' : 'пропуск')
        }`
        return (
          <li key={day} title={text} className="flex flex-col items-center gap-1">
            <span aria-hidden className={`text-[11px] ${isToday ? 'font-semibold text-zinc-100' : 'text-zinc-500'}`}>
              {WEEKDAYS[weekdayIndex(day)]}
            </span>
            <span
              className={`grid size-7 place-items-center rounded-lg transition-colors duration-300 ${
                status === 'full'
                  ? 'bg-emerald-500 text-emerald-950'
                  : status === 'mini'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : before
                      ? 'border border-dashed border-zinc-800'
                      : 'bg-zinc-800'
              } ${isToday && !status ? 'ring-1 ring-zinc-500' : ''}`}
            >
              {status === 'full' && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
              {status === 'mini' && <span aria-hidden className="text-[11px] font-semibold">2м</span>}
              <span className="sr-only">{text}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
