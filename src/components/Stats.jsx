import { useState } from 'react'
import { votesLabel } from '../lib/dates.js'
import { countVotes, isArchived, monthOf, votesByIdentity } from '../lib/schedule.js'
import Heatmap from './Heatmap.jsx'
import MonthSummary from './MonthSummary.jsx'
import WeekSummary from './WeekSummary.jsx'

export default function Stats({ habits, today, onRestore }) {
  const [month, setMonth] = useState(monthOf(today))
  const archived = habits.filter(isArchived)
  const firstMonth = monthOf(habits.flatMap((h) => [h.createdAt, ...Object.keys(h.log)]).sort()[0] ?? today)
  const identities = votesByIdentity(habits, today)
  const max = Math.max(1, ...identities.map((i) => i.votes))
  const total = habits.reduce((sum, h) => sum + countVotes(h, today), 0)

  return (
    <>
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Статистика</h2>
      <p className="mt-1 mb-8 text-sm text-zinc-400">Всего {votesLabel(total)} за того, кем вы становитесь</p>

      {habits.length > 0 && <WeekSummary habits={habits} title="Эта неделя" day={today} today={today} />}
      {habits.length > 0 && <MonthSummary habits={habits} month={month} today={today} firstMonth={firstMonth} onMonth={setMonth} />}

      <section className="mb-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5">
        <h3 className="font-semibold">Голоса по идентичностям</h3>
        {identities.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-400">Создайте привычку, и здесь появятся её голоса.</p>
        ) : (
          <ul className="mt-4 space-y-5">
            {identities.map(({ identity, votes, habits: names }) => (
              <li key={identity.toLowerCase()}>
                <div className="flex items-baseline justify-between gap-4">
                  <p className="min-w-0 text-sm break-words">Я — человек, который {identity}</p>
                  <p className="shrink-0 text-sm font-semibold tabular-nums">{votesLabel(votes)}</p>
                </div>
                <div aria-hidden className="mt-2 h-2 rounded-r bg-zinc-800">
                  <div
                    className="h-full rounded-r bg-emerald-500 transition-[width] duration-500"
                    style={{ width: `${(votes / max) * 100}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs break-words text-zinc-400">{names.join(', ')}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Heatmap habits={habits} today={today} />

      {archived.length > 0 && (
        <section className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5">
          <h3 className="font-semibold">Архив</h3>
          <ul className="mt-3 space-y-3">
            {archived.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-4">
                <div className="min-w-0 text-sm">
                  <p className="break-words">{h.name}</p>
                  <p className="text-zinc-400">{votesLabel(countVotes(h, today))}</p>
                </div>
                <button
                  onClick={() => onRestore(h)}
                  aria-label={`Вернуть «${h.name}»`}
                  className="h-10 shrink-0 rounded-xl bg-zinc-800 px-4 text-sm font-medium transition hover:bg-zinc-700 active:scale-95"
                >
                  Вернуть
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
