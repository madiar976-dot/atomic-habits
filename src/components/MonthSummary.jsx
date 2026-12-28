import { ChevronLeft, ChevronRight } from 'lucide-react'
import { fromKey, votesLabel } from '../lib/dates.js'
import { monthOf, monthSummary, nextMonth, prevMonth } from '../lib/schedule.js'

const names = (rows) => rows.map((r) => `«${r.name}»`).join(', ')

/** title — карточка на главном экране; onMonth — листание месяцев в статистике */
export default function MonthSummary({ habits, month, today, title, firstMonth, onMonth }) {
  const { votes, before, rows, strong, weak } = monthSummary(habits, month, today)
  const diff = votes - before
  const label = fromKey(`${month}-01`).toLocaleDateString('ru-RU', { month: 'long' })
  const name = label[0].toUpperCase() + label.slice(1) + (month.slice(0, 4) === today.slice(0, 4) ? '' : ` ${month.slice(0, 4)}`)

  const arrow = (Icon, text, to, disabled) => (
    <button
      onClick={() => onMonth(to)}
      disabled={disabled}
      aria-label={text}
      className="grid size-10 place-items-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 disabled:pointer-events-none disabled:opacity-30"
    >
      <Icon className="size-5" aria-hidden />
    </button>
  )

  return (
    <section className="mb-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-semibold">{title ?? name}</h3>
        {title ? (
          <p className="shrink-0 text-sm text-zinc-400">{name}</p>
        ) : (
          <div className="-my-2 -mr-2 flex">
            {arrow(ChevronLeft, 'Предыдущий месяц', prevMonth(month), month <= firstMonth)}
            {arrow(ChevronRight, 'Следующий месяц', nextMonth(month), month >= monthOf(today))}
          </div>
        )}
      </div>
      <p className="mt-2 text-sm text-zinc-300">
        <span className="font-semibold text-emerald-400">{votesLabel(votes)}</span>
        {before > 0 &&
          (diff === 0
            ? ', столько же, как месяцем раньше'
            : `, на ${Math.abs(diff)} ${diff > 0 ? 'больше' : 'меньше'}, чем месяцем раньше`)}
      </p>
      {rows.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {rows.map((r) => (
            <li key={r.id} className="flex justify-between gap-4">
              <span className="min-w-0 break-words text-zinc-300">{r.name}</span>
              <span className={`shrink-0 tabular-nums ${r.missed ? 'text-zinc-400' : 'text-emerald-400'}`}>
                {r.done} из {r.total}
              </span>
            </li>
          ))}
        </ul>
      )}
      {strong.length > 0 && <p className="mt-3 text-sm text-zinc-300">Закрепляется: {names(strong)}.</p>}
      {weak.length > 0 && (
        <p className="mt-1.5 text-sm text-zinc-400">Буксует: {names(weak)}. Упростите или выберите меньше дней.</p>
      )}
    </section>
  )
}
