import { Bell, Check, Flame, Link2, Timer } from 'lucide-react'
import { addDays, plural, votesLabel } from '../lib/dates.js'
import { countVotes, isAtRisk, isPlanned, milestone, streaks, weekProgress } from '../lib/schedule.js'
import Advice from './Advice.jsx'
import { CardTitle, Details, EditButton, MilestoneBadge, RiskBadge } from './CardParts.jsx'
import WeekTracker from './WeekTracker.jsx'

export default function HabitCard({ habit, today, onMark, onEdit, canAdvise }) {
  const status = habit.log[today] // undefined | 'full' | 'mini'
  const toggle = (type) => onMark(status === type ? null : type)
  const { current, best } = streaks(habit, today)
  const inRow = (n) => (habit.perWeek ? `${n} ${plural(n, 'неделя', 'недели', 'недель')} подряд` : `${n} подряд`)
  const week = habit.perWeek ? weekProgress(habit, today) : null
  const yesterday = addDays(today, -1)
  const forgot = isPlanned(habit, yesterday) && !habit.log[yesterday]
  const reached = milestone(habit, today)
  const risk = isAtRisk(habit, today)
    ? 'Не прерывай цепочку сегодня'
    : week && !status && isPlanned(habit, today) && 'Сделайте сегодня, чтобы успеть за неделю'

  return (
    <li
      className={`rounded-2xl border p-4 transition-colors duration-300 sm:p-5 ${
        status
          ? 'border-emerald-500/30 bg-emerald-500/5'
          : risk
            ? 'border-amber-400/30 bg-amber-400/5'
            : 'border-zinc-800 bg-zinc-900'
      }`}
    >
      {risk && <RiskBadge>{risk}</RiskBadge>}
      {reached && <MilestoneBadge days={reached} identity={habit.identity} />}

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

        <CardTitle habit={habit} />
        <EditButton habit={habit} onEdit={onEdit} />
      </div>

      <Details
        className="sm:pl-10"
        rows={[
          [Link2, habit.trigger && `После того как я ${habit.trigger}`],
          [Timer, habit.mini && `Если нет сил: ${habit.mini}`],
          [Bell, habit.remindAt && `Напомнить в ${habit.remindAt}`],
        ]}
      />

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:pl-10">
        <div>
          <WeekTracker habit={habit} today={today} onMark={onMark} />
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
            {week && (
              <span className={week.done >= week.goal ? 'font-medium text-emerald-300' : 'text-zinc-200'}>
                {week.done} из {week.goal} на этой неделе
              </span>
            )}
            {current > 1 && (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                <Flame className="size-3.5" aria-hidden />
                {inRow(current)}
              </span>
            )}
            {best > 1 && best > current && <span>Рекорд: {inRow(best)}</span>}
            <span>Отдано {votesLabel(countVotes(habit, today))}</span>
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
      {canAdvise && <Advice habit={habit} today={today} />}
    </li>
  )
}
