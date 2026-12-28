import { Check } from 'lucide-react'
import { WEEKDAYS, formatDay, lastDays, weekdayIndex } from '../lib/dates.js'
import { isPlanned } from '../lib/schedule.js'

const LABELS = { full: 'выполнено', mini: 'мини-версия' }
// Каждое нажатие — следующий вариант: выполнено, 2 минуты, пусто
const NEXT = { undefined: 'full', full: 'mini', mini: null }

export default function WeekTracker({ habit, today, onMark }) {
  return (
    <ol className="-mx-1 flex sm:mx-0" aria-label="Последние 7 дней">
      {lastDays(today, 7).map((day) => {
        const status = habit.log[day]
        const isToday = day === today
        const free = !status && (day < habit.createdAt || !isPlanned(habit, day))
        const text = `${formatDay(day)}: ${
          LABELS[status] ?? (free ? 'не по плану' : isToday ? 'ещё не отмечено' : 'пропуск')
        }`
        return (
          <li key={day} className="flex-1 sm:flex-none">
            <button
              type="button"
              onClick={() => onMark(NEXT[status], day)}
              title={text}
              aria-label={`${text}. Изменить отметку`}
              className="group flex w-full flex-col items-center gap-1 rounded-lg py-1 sm:w-9"
            >
              <span aria-hidden className={`text-[11px] ${isToday ? 'font-semibold text-zinc-100' : 'text-zinc-400'}`}>
                {WEEKDAYS[weekdayIndex(day)]}
              </span>
              <span
                aria-hidden
                className={`grid size-7 place-items-center rounded-lg transition duration-300 group-active:scale-90 ${
                  status === 'full'
                    ? 'bg-emerald-500 text-emerald-950'
                    : status === 'mini'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : free
                        ? 'border border-dashed border-zinc-700 group-hover:border-zinc-500'
                        : 'bg-zinc-800 group-hover:bg-zinc-700'
                } ${isToday && !status ? 'ring-1 ring-zinc-500' : ''}`}
              >
                {status === 'full' && <Check className="size-3.5" strokeWidth={3} />}
                {status === 'mini' && <span className="text-[11px] font-semibold">2м</span>}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
