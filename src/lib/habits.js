import { addDays } from './dates.js'

const STORAGE_KEY = 'atomic-habits:v1'

/**
 * Привычка: { id, name, identity, trigger, mini, createdAt, log }
 * log: { 'ГГГГ-ММ-ДД': 'full' | 'mini' } — каждая запись это один голос за идентичность.
 */
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

function seedHabits(today) {
  const log = (entries) =>
    Object.fromEntries(entries.map(([ago, type]) => [addDays(today, -ago), type]))
  return [
    {
      id: newId(),
      name: 'Читать 20 минут',
      identity: 'читает каждый день',
      trigger: 'налью утренний кофе',
      mini: 'Прочитать одну страницу',
      createdAt: addDays(today, -6),
      isExample: true,
      log: log([[6, 'full'], [5, 'full'], [4, 'mini'], [3, 'full'], [2, 'full'], [1, 'full']]),
    },
    {
      // Вчера пропуск — сразу видно, как работает «Никогда не пропускай дважды».
      id: newId(),
      name: 'Тренировка 30 минут',
      identity: 'заботится о своём теле',
      trigger: 'приду домой с работы',
      mini: 'Надеть форму и сделать 5 приседаний',
      createdAt: addDays(today, -6),
      isExample: true,
      log: log([[6, 'full'], [4, 'full'], [3, 'mini'], [2, 'full']]),
    },
  ]
}

const isHabit = (h) =>
  h && typeof h.id === 'string' && typeof h.name === 'string' && typeof h.identity === 'string' &&
  typeof h.createdAt === 'string' && h.log && typeof h.log === 'object'

export function parseHabits(raw) {
  try {
    const data = JSON.parse(raw)
    return Array.isArray(data) && data.every(isHabit) ? data : null
  } catch {
    return null
  }
}

export function loadHabits(today) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw !== null) {
      const habits = parseHabits(raw)
      if (habits) return habits
      // Данные повреждены: сохраняем копию, прежде чем начать заново.
      localStorage.setItem(`${STORAGE_KEY}:backup`, raw)
    }
  } catch {
    // localStorage недоступен — работаем в памяти
  }
  return seedHabits(today)
}

export function saveHabits(habits) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits))
    return true
  } catch {
    return false
  }
}

// Изменения из другой вкладки браузера
export function subscribeHabits(onChange) {
  const handler = (e) => {
    if (e.key !== STORAGE_KEY || e.newValue === null) return
    const habits = parseHabits(e.newValue)
    if (habits) onChange(habits)
  }
  window.addEventListener('storage', handler)
  return () => window.removeEventListener('storage', handler)
}

export const countVotes = (habit) => Object.keys(habit.log).length

// Вчера пропуск, а сегодня ещё не отмечено
export function isAtRisk(habit, today) {
  const yesterday = addDays(today, -1)
  return habit.createdAt <= yesterday && !habit.log[yesterday] && !habit.log[today]
}

// «Я — человек, который читает.» → «читает»
export const cleanIdentity = (text) =>
  text.trim().replace(/^я\s*[—–-]\s*человек,?\s*(который|которая)\s+/i, '').replace(/[.\s]+$/, '')

export const cleanTrigger = (text) =>
  text.trim().replace(/^после того,?\s+как\s+(я\s+)?/i, '').replace(/[.,\s]+$/, '')

export function votesByIdentity(habits) {
  const groups = new Map()
  for (const habit of habits) {
    const key = habit.identity.toLowerCase()
    const group = groups.get(key) ?? { identity: habit.identity, votes: 0, habits: [] }
    group.votes += countVotes(habit)
    group.habits.push(habit.name)
    groups.set(key, group)
  }
  return [...groups.values()].sort((a, b) => b.votes - a.votes)
}

export function dayStats(habits, day) {
  const done = habits.filter((h) => h.log[day]).length
  const total = habits.filter((h) => h.createdAt <= day || h.log[day]).length
  return { done, total }
}
