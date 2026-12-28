import { Plus } from 'lucide-react'
import { addDays, formatFullDay, plural, weekdayIndex } from '../lib/dates.js'
import { countVotes, dayStats, isArchived, isOpen, isQuit, monthOf, prevMonth } from '../lib/schedule.js'
import HabitCard from './HabitCard.jsx'
import MonthSummary from './MonthSummary.jsx'
import QuitCard from './QuitCard.jsx'
import WeekSummary from './WeekSummary.jsx'

const PARTS = [['morning', 'Утро'], ['day', 'День'], ['evening', 'Вечер'], ['', 'В любое время']]
// Внутри части дня — по времени напоминания, без времени в конце
const byTime = (a, b) => (a.remindAt || '99').localeCompare(b.remindAt || '99')

export default function Today({ habits, today, onMark, onEdit, onAdd, canAdvise }) {
  const { done, total } = dayStats(habits, today, today)
  const votes = habits.reduce((sum, h) => sum + countVotes(h, today), 0)
  const allDone = total > 0 && done === total
  const date = formatFullDay(today)
  const active = habits.filter((h) => !isArchived(h))
  const quits = active.filter(isQuit)
  const planned = active.filter((h) => !isQuit(h) && (h.log[today] || isOpen(h, today)))
  const free = active.filter((h) => !isQuit(h) && !planned.includes(h))
  const hasParts = planned.some((h) => h.part)
  // Итог показываем в воскресенье и ещё раз в понедельник, если воскресенье пропустили
  const weekday = weekdayIndex(today)
  const summaryDay = weekday === 6 ? today : weekday === 0 ? addDays(today, -1) : null
  // Итог прошлого месяца — первые три дня нового; повтор недели в понедельник тогда не нужен
  const lastMonth = prevMonth(monthOf(today))
  const showMonth = today.slice(8) <= '03' && habits.some((h) => monthOf(h.createdAt) <= lastMonth)
  const showSummary = summaryDay && !(showMonth && weekday === 0) && habits.some((h) => h.createdAt < summaryDay)

  const cards = (list) => (
    <ul className="space-y-4">
      {list.map((habit) => {
        const Card = isQuit(habit) ? QuitCard : HabitCard
        return (
          <Card
            key={habit.id}
            habit={habit}
            today={today}
            onMark={(type, day) => onMark(habit.id, type, day)}
            onEdit={() => onEdit(habit)}
            canAdvise={canAdvise}
          />
        )
      })}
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

      {showMonth && <MonthSummary habits={habits} month={lastMonth} today={today} title="Итог месяца" />}
      {showSummary && <WeekSummary habits={habits} title="Итог недели" day={summaryDay} today={today} />}

      {active.length === 0 ? (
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
          {hasParts ? (
            <div className="space-y-8">
              {PARTS.map(([id, label]) => {
                const list = planned.filter((h) => (h.part || '') === id).sort(byTime)
                return (
                  list.length > 0 && (
                    <section key={label}>
                      <h3 className="mb-3 font-semibold">{label}</h3>
                      {cards(list)}
                    </section>
                  )
                )
              })}
            </div>
          ) : (
            cards(planned)
          )}
          {quits.length > 0 && (
            <section className={planned.length ? 'mt-8' : ''}>
              <h3 className="mb-3 font-semibold">Бросаю</h3>
              {cards(quits)}
            </section>
          )}
          {free.length > 0 && (
            <section className={planned.length || quits.length ? 'mt-8' : ''}>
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
