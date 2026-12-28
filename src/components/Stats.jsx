import { countVotes, votesByIdentity } from '../lib/habits.js'
import { votesLabel } from '../lib/dates.js'
import Heatmap from './Heatmap.jsx'
import WeekSummary from './WeekSummary.jsx'

export default function Stats({ habits, today }) {
  const identities = votesByIdentity(habits)
  const max = Math.max(1, ...identities.map((i) => i.votes))
  const total = habits.reduce((sum, h) => sum + countVotes(h), 0)

  return (
    <>
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Статистика</h2>
      <p className="mt-1 mb-8 text-sm text-zinc-400">Всего {votesLabel(total)} за того, кем вы становитесь</p>

      {habits.length > 0 && <WeekSummary habits={habits} title="Эта неделя" day={today} today={today} />}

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
    </>
  )
}
