import { Bell, RotateCcw, Shuffle, Zap } from 'lucide-react'
import { plural } from '../lib/dates.js'
import { isAtRisk, milestone, streaks } from '../lib/schedule.js'
import Advice from './Advice.jsx'
import { CardTitle, Details, EditButton, MilestoneBadge, RiskBadge } from './CardParts.jsx'
import WeekTracker from './WeekTracker.jsx'

/** Вредная привычка: чистые дни считаются сами, отмечается только срыв */
export default function QuitCard({ habit, today, onMark, onEdit, canAdvise }) {
  const slipped = habit.log[today] === 'slip'
  const atRisk = isAtRisk(habit, today)
  const reached = milestone(habit, today)
  const { current, best } = streaks(habit, today)

  return (
    <li
      className={`rounded-2xl border p-4 transition-colors duration-300 sm:p-5 ${
        atRisk || slipped ? 'border-amber-400/30 bg-amber-400/5' : 'border-zinc-800 bg-zinc-900'
      }`}
    >
      {atRisk && <RiskBadge>Вчера был срыв. Сегодня не повторяем</RiskBadge>}
      {reached && <MilestoneBadge days={reached} identity={habit.identity} />}

      <div className="flex items-start gap-3">
        <CardTitle habit={habit} />
        <EditButton habit={habit} onEdit={onEdit} />
      </div>

      <p className="mt-3 text-sm text-zinc-300">
        {slipped ? (
          'Один срыв ничего не решает. Завтра начинаем снова.'
        ) : current === 0 ? (
          'Сегодня первый день'
        ) : (
          <>
            <span className="text-2xl font-semibold text-emerald-400 tabular-nums">{current}</span>{' '}
            {plural(current, 'день', 'дня', 'дней')} без срыва
          </>
        )}
      </p>

      <Details
        rows={[
          [Zap, habit.trigger && `Что подталкивает: ${habit.trigger}`],
          [Shuffle, habit.mini && `Вместо этого: ${habit.mini}`],
          [Bell, habit.remindAt && `Напомнить в ${habit.remindAt}`],
        ]}
      />

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <WeekTracker habit={habit} today={today} onMark={onMark} />
          <p className="mt-2 text-xs text-zinc-400">
            {best > current && best > 1 ? `Рекорд: ${best} ${plural(best, 'день', 'дня', 'дней')}. ` : ''}
            Чистые дни считаются сами.
          </p>
        </div>
        <button
          onClick={() => onMark(slipped ? null : 'slip')}
          aria-pressed={slipped}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-medium transition active:scale-95 sm:h-10 ${
            slipped ? 'bg-amber-400/15 text-amber-300 hover:bg-amber-400/25' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
          }`}
        >
          {slipped && <RotateCcw className="size-4" aria-hidden />}
          {slipped ? 'Отменить срыв' : 'Был срыв'}
        </button>
      </div>
      {canAdvise && <Advice habit={habit} today={today} />}
    </li>
  )
}
