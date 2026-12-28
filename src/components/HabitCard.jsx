import { Bell, Check, Flame, Link2, Pencil, Timer, TriangleAlert } from 'lucide-react'
import { countVotes } from '../lib/habits.js'
import { addDays, votesLabel } from '../lib/dates.js'
import { isPlanned, streaks } from '../lib/schedule.js'
import WeekTracker from './WeekTracker.jsx'

export default function HabitCard({ habit, today, atRisk, onMark, onEdit }) {
  const status = habit.log[today] // undefined | 'full' | 'mini'
  const toggle = (type) => onMark(status === type ? null : type)
  const { current, best } = streaks(habit, today)
  const yesterday = addDays(today, -1)
  const forgot = habit.createdAt <= yesterday && isPlanned(habit, yesterday) && !habit.log[yesterday]

  return (
    <li
      className={`rounded-2xl border p-4 transition-colors duration-300 sm:p-5 ${
        status
          ? 'border-emerald-500/30 bg-emerald-500/5'
          : atRisk
            ? 'border-amber-400/30 bg-amber-400/5'
            : 'border-zinc-800 bg-zinc-900'
      }`}
    >
      {atRisk && (
        <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-300">
          <TriangleAlert className="size-3.5" aria-hidden />
          Не прерывай цепочку сегодня
        </p>
      )}

      <div className="flex items-start gap-3">
        <button
          role="checkbox"
          aria-checked={Boolean(status)}
          aria-label={`${habit.name}: выполнено сегодня`}
          onClick={() => onMark(status ? null : 'full')}
          className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border-2 transition active:scale-90 ${
            status
              ? 'border-emerald-500 bg-emerald-500 text-emerald-950'
              : 'border-zinc-600 hover:border-emerald-500'
          }`}
        >
          {status && <Check className="size-4 animate-pop" strokeWidth={3.5} aria-hidden />}
        </button>

        <div className="min-w-0 flex-1">
          <h3 className="font-semibold break-words">
            {habit.name}
            {habit.isExample && (
              <span className="ml-2 rounded-md bg-zinc-800 px-1.5 py-0.5 align-middle text-xs font-normal text-zinc-400">
                пример
              </span>
            )}
          </h3>
          <p className="mt-0.5 text-sm break-words text-zinc-400">Я — человек, который {habit.identity}</p>
        </div>

        <button
          onClick={onEdit}
          aria-label={`Изменить «${habit.name}»`}
          title="Изменить"
          className="-mt-1 -mr-1 grid size-10 shrink-0 place-items-center rounded-lg text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
        >
          <Pencil className="size-4" aria-hidden />
        </button>
      </div>

      {(habit.trigger || habit.mini || habit.remindAt) && (
        <ul className="mt-3 space-y-1.5 text-sm text-zinc-300 sm:pl-10">
          {habit.trigger && (
            <li className="flex gap-2">
              <Link2 className="mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden />
              <span className="min-w-0 break-words">После того как я {habit.trigger}</span>
            </li>
          )}
          {habit.mini && (
            <li className="flex gap-2">
              <Timer className="mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden />
              <span className="min-w-0 break-words">Если нет сил: {habit.mini}</span>
            </li>
          )}
          {habit.remindAt && (
            <li className="flex gap-2">
              <Bell className="mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden />
              <span>Напомнить в {habit.remindAt}</span>
            </li>
          )}
        </ul>
      )}

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:pl-10">
        <div>
          <WeekTracker habit={habit} today={today} onMark={onMark} />
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
            {current > 1 && (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                <Flame className="size-3.5" aria-hidden />
                {current} подряд
              </span>
            )}
            {best > 1 && best > current && <span>Рекорд: {best} подряд</span>}
            <span>Отдано {votesLabel(countVotes(habit))}</span>
          </p>
          {forgot && <p className="mt-1 text-xs text-zinc-400">Забыли отметить вчера? Нажмите на день.</p>}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => toggle('full')}
            aria-pressed={status === 'full'}
            className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition active:scale-95 sm:h-10 sm:flex-none ${
              status === 'full'
                ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-emerald-500 text-emerald-950 hover:bg-emerald-400'
            }`}
          >
            <Check className="size-4" strokeWidth={2.5} aria-hidden />
            {status === 'full' ? 'Выполнено' : 'Выполнить'}
          </button>
          <button
            onClick={() => toggle('mini')}
            aria-pressed={status === 'mini'}
            title={habit.mini ? `Мини-версия: ${habit.mini}` : 'Мини-версия на 2 минуты'}
            className={`flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition active:scale-95 sm:h-10 ${
              status === 'mini'
                ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            {status === 'mini' ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : <Timer className="size-3.5" aria-hidden />}
            2 мин
          </button>
        </div>
      </div>
    </li>
  )
}
