import { addDays } from './dates.js'

const STORAGE_KEY = 'atomic-habits:v1'

/**
 * Привычка: { id, name, identity, trigger, mini, createdAt, log, days, perWeek, remindAt, kind, part, off }
 * days: '024' — дни недели (0 — понедельник), пусто — каждый день; perWeek: 1–6 — вместо days, в любые дни
 * remindAt: 'ЧЧ:ММ' или пусто; part: 'morning' | 'day' | 'evening' или пусто; off: дни в архиве (schedule.js)
 * log: { 'ГГГГ-ММ-ДД': 'full' | 'mini' } — каждая запись это один голос за идентичность.
 * kind: 'quit' — вредная привычка: в log только срывы ('slip'), голосом считается день без срыва.
 */
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export function seedHabits(today) {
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

export function loadHabits() {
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
  return []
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

// «Я — человек, который читает.» → «читает»
export const cleanIdentity = (text) =>
  text.trim().replace(/^я\s*[—–-]\s*человек,?\s*(который|которая)\s+/i, '').replace(/[.\s]+$/, '')

export const cleanTrigger = (text) =>
  text.trim().replace(/^после того,?\s+как\s+(я\s+)?/i, '').replace(/[.,\s]+$/, '')
