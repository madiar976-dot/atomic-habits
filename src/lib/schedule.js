import { addDays, weekdayIndex } from './dates.js'

// days: цифры дней недели, '024' — Пн, Ср, Пт. Пусто — каждый день.
export const isPlanned = (habit, day) => !habit.days || habit.days.includes(weekdayIndex(day))

/** Предыдущий плановый день пропущен, а сегодня привычка по плану и ещё не отмечена */
export function isAtRisk(habit, today) {
  if (habit.log[today] || !isPlanned(habit, today)) return false
  for (let ago = 1; ago <= 7; ago++) {
    const day = addDays(today, -ago)
    // Отметка в свободный день тоже закрывает пропуск
    if (day < habit.createdAt || habit.log[day]) return false
    if (isPlanned(habit, day)) return true
  }
  return false
}

/** Серия выполненных подряд плановых дней. Сегодняшний день серию не прерывает. */
export function streaks(habit, today) {
  const first = Object.keys(habit.log).sort()[0]
  let current = 0
  let best = 0
  for (let day = first; day && day <= today; day = addDays(day, 1)) {
    if (habit.log[day]) best = Math.max(best, ++current)
    else if (isPlanned(habit, day) && day !== today) current = 0
  }
  return { current, best }
}

export function dayStats(habits, day) {
  const done = habits.filter((h) => h.log[day]).length
  const total = habits.filter((h) => h.log[day] || (h.createdAt <= day && isPlanned(h, day))).length
  return { done, total }
}

/** Неделя с понедельника по day. today нужен, чтобы не считать незаконченный день пропуском. */
export function weekSummary(habits, day, today) {
  const length = weekdayIndex(day) + 1
  const days = Array.from({ length }, (_, i) => addDays(day, i + 1 - length))
  const rows = habits.map((h) => ({
    id: h.id,
    name: h.name,
    done: days.filter((d) => h.log[d]).length,
    total: days.filter((d) => h.log[d] || (d !== today && h.createdAt <= d && isPlanned(h, d))).length,
  }))
  const votes = rows.reduce((sum, r) => sum + r.done, 0)
  // С той же частью прошлой недели, чтобы сравнение было честным
  const before = days.reduce((sum, d) => sum + habits.filter((h) => h.log[addDays(d, -7)]).length, 0)
  const weakest = rows
    .filter((r) => r.done < r.total)
    .sort((a, b) => a.done / a.total - b.done / b.total)[0]
  return { from: days[0], to: day, rows: rows.filter((r) => r.total), votes, before, weakest }
}
