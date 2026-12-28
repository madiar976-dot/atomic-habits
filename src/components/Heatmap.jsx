import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { MONTHS, WEEKDAYS, addDays, formatDay, fromKey, weekdayIndex } from '../lib/dates.js'
import { dayStats } from '../lib/schedule.js'

const WEEKS = 26
// Один тон: чем ярче, тем больше привычек выполнено
const LEVELS = ['bg-zinc-800', 'bg-emerald-900', 'bg-emerald-700', 'bg-emerald-500', 'bg-emerald-300']

const levelOf = ({ done, total }) => (done === 0 ? 0 : Math.max(1, Math.ceil((done / total) * 4)))

export default function Heatmap({ habits, today }) {
  const scroller = useRef(null)
  const [selected, setSelected] = useState(null)

  const weeks = useMemo(() => {
    const start = addDays(today, -weekdayIndex(today) - (WEEKS - 1) * 7)
    return Array.from({ length: WEEKS }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const day = addDays(start, w * 7 + d)
        return { day, future: day > today, ...dayStats(habits, day, today) }
      }),
    )
  }, [habits, today])

  // На узком экране сразу показываем последние недели
  useLayoutEffect(() => {
    scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [])

  const days = weeks.flat().filter((d) => !d.future)
  const active = days.filter((d) => d.done > 0).length
  const current = days.find((d) => d.day === (selected ?? today))

  // Подпись месяца — над неделей, в которую попадает его первое число
  const monthOf = (week) => {
    const first = week.find(({ day }) => day.endsWith('-01'))
    return first ? MONTHS[fromKey(first.day).getMonth()] : ''
  }

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5">
      <h3 className="font-semibold">Карта активности</h3>
      <p className="mt-1 text-sm text-zinc-400">Активных дней за полгода: {active}</p>

      <div className="mt-4 flex gap-2">
        <div aria-hidden className="grid grid-rows-[1rem_repeat(7,1rem)] gap-1 text-[11px] leading-4 text-zinc-500">
          <span />
          {WEEKDAYS.map((d, i) => (
            <span key={d}>{i % 2 === 0 ? d : ''}</span>
          ))}
        </div>
        <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto pb-2">
          <div
            role="img"
            aria-label={`Тепловая карта за ${WEEKS} недель, активных дней: ${active}`}
            className="flex w-max gap-1"
            onMouseLeave={() => setSelected(null)}
          >
            {weeks.map((week) => (
              <div key={week[0].day} className="grid w-4 grid-cols-[1rem] grid-rows-[1rem_repeat(7,1rem)] gap-1">
                <span className="text-[11px] leading-4 whitespace-nowrap text-zinc-500">{monthOf(week)}</span>
                {week.map((d) =>
                  d.future ? (
                    <span key={d.day} />
                  ) : (
                    <span
                      key={d.day}
                      onMouseEnter={() => setSelected(d.day)}
                      onClick={() => setSelected(d.day)}
                      className={`rounded-[4px] transition-colors ${LEVELS[levelOf(d)]} ${
                        d.day === current.day ? 'ring-1 ring-zinc-300' : ''
                      }`}
                    />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-zinc-400">
        <p>
          <span className="text-zinc-200">{current.day === today ? 'Сегодня' : formatDay(current.day)}</span>
          {current.total ? `: выполнено ${current.done} из ${current.total}` : ': ничего не запланировано'}
        </p>
        <p className="flex items-center gap-1" aria-hidden>
          <span className="mr-1">Меньше</span>
          {LEVELS.map((c) => (
            <span key={c} className={`size-3 rounded-[3px] ${c}`} />
          ))}
          <span className="ml-1">Больше</span>
        </p>
      </div>
    </section>
  )
}
