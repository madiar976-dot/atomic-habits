import { addDays, weekdayIndex } from './dates.js'

// Правила дней: расписание, цель на неделю, вредные привычки, архив.
// Повторены в reminders/Code.gs, совпадение проверяют тесты.

export const isQuit = (habit) => habit.kind === 'quit'

// off: дни в архиве, 'с:до,с:' — конец не входит, пустой конец означает «в архиве сейчас»
export const isOff = (habit, day) =>
  (habit.off || '').split(',').some((range) => {
    const [from, to] = range.split(':')
    return from && from <= day && (!to || day < to)
  })
export const isArchived = (habit) => (habit.off || '').endsWith(':')
export const offArchived = (habit, today) => [habit.off, `${today}:`].filter(Boolean).join(',')
export function offRestored(habit, today) {
  const ranges = habit.off.split(',')
  const from = ranges.pop().slice(0, -1)
  return [...ranges, from < today && `${from}:${today}`].filter(Boolean).join(',')
}

const isActive = (habit, day) => day >= habit.createdAt && !isOff(habit, day)

const weekOf = (day) => {
  const monday = addDays(day, -weekdayIndex(day))
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

/** Цель на неделю; в неполную неделю (начало, архив) не больше доступных дней */
export function weekProgress(habit, day) {
  const days = weekOf(day)
  const available = days.filter((d) => habit.log[d] || isActive(habit, d)).length
  return { done: days.filter((d) => habit.log[d]).length, goal: Math.min(habit.perWeek, available) }
}

/**
 * Нужно ли делать привычку именно в этот день.
 * perWeek: «несколько раз в неделю» — день обязателен, только когда иначе цель уже не успеть.
 * days: '024' — Пн, Ср, Пт; пусто — каждый день.
 */
export function isPlanned(habit, day) {
  if (!isActive(habit, day)) return false
  if (!habit.perWeek) return !habit.days || habit.days.includes(weekdayIndex(day))
  const days = weekOf(day)
  const before = days.filter((d) => d < day && habit.log[d]).length
  const left = days.filter((d) => d >= day && isActive(habit, d)).length
  const need = weekProgress(habit, day).goal - before
  return need > 0 && need >= left
}

/** Голос за день. У вредной привычки это прошедший день без срыва. */
export const isDone = (habit, day, today) =>
  isQuit(habit) ? day < today && isActive(habit, day) && habit.log[day] !== 'slip' : Boolean(habit.log[day])

/** Привычку сегодня ещё стоит сделать */
export function isOpen(habit, today) {
  if (isQuit(habit) || habit.log[today]) return false
  if (!habit.perWeek) return isPlanned(habit, today)
  const { done, goal } = weekProgress(habit, today)
  return isActive(habit, today) && done < goal
}

/** Предыдущий плановый день пропущен (или был срыв), и сегодня важно вернуться */
export function isAtRisk(habit, today) {
  if (isQuit(habit)) {
    return isActive(habit, today) && !habit.log[today] && habit.log[addDays(today, -1)] === 'slip'
  }
  if (habit.log[today] || !isPlanned(habit, today)) return false
  for (let ago = 1; ago <= 7; ago++) {
    const day = addDays(today, -ago)
    // Отметка в свободный день тоже закрывает пропуск
    if (day < habit.createdAt || habit.log[day]) return false
    if (isPlanned(habit, day)) return true
  }
  return false
}

/** Серия: плановые дни подряд, недели подряд или дни без срыва. Сегодняшний день её не прерывает. */
export function streaks(habit, today) {
  let current = 0
  let best = 0
  const hit = () => (best = Math.max(best, ++current))

  if (isQuit(habit)) {
    for (let day = habit.createdAt; day <= today; day = addDays(day, 1)) {
      if (isDone(habit, day, today)) hit()
      else if (habit.log[day] === 'slip') current = 0
    }
    return { current, best }
  }

  const first = Object.keys(habit.log).sort()[0]
  if (habit.perWeek) {
    for (let day = first && weekOf(first)[0]; day && day <= today; day = addDays(day, 7)) {
      const { done, goal } = weekProgress(habit, day)
      if (goal && done >= goal) hit()
      else if (goal && addDays(day, 7) <= today) current = 0
    }
    return { current, best }
  }
  for (let day = first; day && day <= today; day = addDays(day, 1)) {
    if (habit.log[day]) hit()
    else if (isPlanned(habit, day) && day !== today) current = 0
  }
  return { current, best }
}

export function countVotes(habit, today) {
  if (!isQuit(habit)) return Object.keys(habit.log).length
  let votes = 0
  for (let day = habit.createdAt; day < today; day = addDays(day, 1)) if (isDone(habit, day, today)) votes++
  return votes
}

const MILESTONES = [7, 30, 100, 365]

/** Веха, достигнутая именно сегодня, или undefined */
export function milestone(habit, today) {
  const days = isQuit(habit) ? streaks(habit, today).current : habit.log[today] ? countVotes(habit, today) : 0
  return MILESTONES.find((m) => m === days)
}

export function votesByIdentity(habits, today) {
  const groups = new Map()
  for (const habit of habits) {
    const key = habit.identity.toLowerCase()
    const group = groups.get(key) ?? { identity: habit.identity, votes: 0, habits: [] }
    group.votes += countVotes(habit, today)
    group.habits.push(habit.name)
    groups.set(key, group)
  }
  return [...groups.values()].sort((a, b) => b.votes - a.votes)
}

// Сегодняшний день вредной привычки ещё не закончился, в счёт он не идёт
const counts = (habit, day, today) =>
  isDone(habit, day, today) || (isPlanned(habit, day) && !(isQuit(habit) && day >= today))

export function dayStats(habits, day, today) {
  const done = habits.filter((h) => isDone(h, day, today)).length
  const total = habits.filter((h) => counts(h, day, today)).length
  return { done, total }
}

/** Итог по привычкам за дни. Незаконченный сегодняшний день пропуском не считается. */
function summarize(habits, days, today) {
  const rows = habits.map((h) => {
    const done = days.filter((d) => isDone(h, d, today)).length
    const total = days.filter((d) => isDone(h, d, today) || (d !== today && counts(h, d, today))).length
    return { id: h.id, name: h.name, quit: isQuit(h), done, total, missed: total - done }
  })
  return { rows, votes: rows.reduce((sum, r) => sum + r.done, 0) }
}

const range = (from, to) => {
  const days = []
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day)
  return days
}

/** Неделя с понедельника по day */
export function weekSummary(habits, day, today) {
  const days = weekOf(day).filter((d) => d <= day)
  const { rows, votes } = summarize(habits, days, today)
  // С той же частью прошлой недели, чтобы сравнение было честным
  const before = summarize(habits, days.map((d) => addDays(d, -7)), today).votes
  const weakest = rows.filter((r) => r.missed > 0).sort((a, b) => a.done / a.total - b.done / b.total)[0]
  // Для цели на неделю показываем саму цель: «1 из 3»
  habits.forEach((h, i) => {
    if (h.perWeek) rows[i].total = Math.max(rows[i].done, weekProgress(h, day).goal)
  })
  return { from: days[0], to: day, rows: rows.filter((r) => r.total), votes, before, weakest }
}

export const monthOf = (day) => day.slice(0, 7)
export const prevMonth = (month) => monthOf(addDays(`${month}-01`, -1))
export const nextMonth = (month) => monthOf(addDays(`${month}-28`, 4))

/** Месяц 'ГГГГ-ММ': что закрепляется, а что буксует */
export function monthSummary(habits, month, today) {
  const last = addDays(`${nextMonth(month)}-01`, -1)
  const isWhole = last < today
  const { rows, votes } = summarize(habits, range(`${month}-01`, isWhole ? last : today), today)
  const prev = prevMonth(month)
  const before = isWhole ? summarize(habits, range(`${prev}-01`, addDays(`${month}-01`, -1)), today).votes : 0
  const shown = rows.filter((r) => r.total).sort((a, b) => b.done / b.total - a.done / a.total)
  return {
    votes,
    before,
    rows: shown,
    strong: shown.filter((r) => r.total >= 4 && r.done / r.total >= 0.8),
    weak: shown.filter((r) => r.missed >= 2 && r.done / r.total < 0.5),
  }
}
