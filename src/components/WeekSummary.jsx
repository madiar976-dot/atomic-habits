import { formatDay, votesLabel, weekdayIndex } from '../lib/dates.js'
import { weekSummary } from '../lib/schedule.js'

export default function WeekSummary({ habits, title, day, today }) {
  const { from, to, votes, before, rows, weakest } = weekSummary(habits, day, today)
  const diff = votes - before
  const isWhole = weekdayIndex(day) === 6 // неполную неделю не сравниваем
  return (
    <section className="mb-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="font-semibold">{title}</h3>
        <p className="shrink-0 text-sm text-zinc-400">
          {from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`}
        </p>
      </div>
      <p className="mt-2 text-sm text-zinc-300">
        <span className="font-semibold text-emerald-400">{votesLabel(votes)}</span>
        {isWhole && before > 0 &&
          (diff === 0
            ? ', столько же, как неделей раньше'
            : `, на ${Math.abs(diff)} ${diff > 0 ? 'больше' : 'меньше'}, чем неделей раньше`)}
      </p>
      {rows.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {rows.map((r) => (
            <li key={r.id} className="flex justify-between gap-4">
              <span className="min-w-0 break-words text-zinc-300">{r.name}</span>
              <span className={`shrink-0 tabular-nums ${r.done >= r.total ? 'text-emerald-400' : 'text-zinc-400'}`}>
                {r.done} из {r.total}
              </span>
            </li>
          ))}
        </ul>
      )}
      {weakest && (
        <p className="mt-3 text-sm text-zinc-400">
          Больше всего внимания просит «{weakest.name}».{' '}
          {weakest.quit ? 'Подумайте, что подталкивает к срыву, и уберите это с глаз.' : 'Попробуйте версию на 2 минуты.'}
        </p>
      )}
    </section>
  )
}
