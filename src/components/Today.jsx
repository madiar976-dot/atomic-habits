import { Plus } from 'lucide-react'
import { addDays, formatFullDay, plural, weekdayIndex } from '../lib/dates.js'
import { countVotes } from '../lib/habits.js'
import { dayStats, isAtRisk, isPlanned } from '../lib/schedule.js'
import HabitCard from './HabitCard.jsx'
import WeekSummary from './WeekSummary.jsx'

export default function Today({ habits, today, onMark, onEdit, onAdd }) {
  const { done, total } = dayStats(habits, today)
  const votes = habits.reduce((sum, h) => sum + countVotes(h), 0)
  const allDone = total > 0 && done === total
  const date = formatFullDay(today)
  const planned = habits.filter((h) => h.log[today] || isPlanned(h, today))
  const free = habits.filter((h) => !planned.includes(h))
  // Итог показываем в воскресенье и ещё раз в понедельник, если воскресенье пропустили
  const weekday = weekdayIndex(today)
  const summaryDay = weekday === 6 ? today : weekday === 0 ? addDays(today, -1) : null
  const showSummary = summaryDay && habits.some((h) => h.createdAt < summaryDay)

  const cards = (list) => (
    <ul className="space-y-4">
      {list.map((habit) => (
        <HabitCard
          key={habit.id}
          habit={habit}
          today={today}
          atRisk={isAtRisk(habit, today)}
          onMark={(type, day) => onMark(habit.id, type, day)}
          onEdit={() => onEdit(habit)}
        />
      ))}
    </ul>
  )

  return (
    <>
      <section className="mb-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Сегодня</h2>
            <p className="mt-1 text-sm text-zinc-400">{date[0].toUpperCase() + date.slice(1)}</p>
          </div>
          <div className="text-right">
            <p key={votes} className="origin-right animate-pop text-3xl font-semibold text-emerald-400 tabular-nums">
              {votes}
            </p>
            <p className="text-sm text-zinc-400">
              {plural(votes, 'голос', 'голоса', 'голосов')} за идентичность
            </p>
          </div>
        </div>

        {total > 0 && (
          <div className="mt-5">
            <div
              role="progressbar"
              aria-label="Выполнено сегодня"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={done}
              className="h-1.5 overflow-hidden rounded-full bg-zinc-800"
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width] duration-500 ease-out"
                style={{ width: `${(done / total) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-zinc-400" aria-live="polite">
              {allDone ? 'Все привычки на сегодня выполнены' : `Выполнено ${done} из ${total}`}
            </p>
          </div>
        )}
      </section>

      {showSummary && <WeekSummary habits={habits} title="Итог недели" day={summaryDay} today={today} />}

      {habits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-700 px-6 py-14 text-center">
          <p className="font-medium">Пока нет привычек</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-400">
            Начните с одной и такой маленькой, чтобы от неё было трудно отказаться.
          </p>
          <button
            onClick={onAdd}
            className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-800 px-4 text-sm font-medium transition hover:bg-zinc-700 active:scale-95"
          >
            <Plus className="size-4" aria-hidden />
            Создать привычку
          </button>
        </div>
      ) : (
        <>
          {cards(planned)}
          {free.length > 0 && (
            <section className={planned.length ? 'mt-8' : ''}>
              <h3 className="font-semibold">Сегодня не по плану</h3>
              <p className="mt-1 mb-4 text-sm text-zinc-400">Можно отдохнуть. Если сделаете, голос всё равно засчитается.</p>
              {cards(free)}
            </section>
          )}
        </>
      )}
    </>
  )
}
