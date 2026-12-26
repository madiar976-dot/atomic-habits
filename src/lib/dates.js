// Все ключи дней — локальные даты в формате ГГГГ-ММ-ДД, поэтому их можно сравнивать как строки.
export function toKey(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

// Полдень, чтобы перевод часов не сдвигал дату.
export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export function addDays(key, n) {
  const date = fromKey(key)
  date.setDate(date.getDate() + n)
  return toKey(date)
}

export const lastDays = (today, n) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1))

// 0 — понедельник, 6 — воскресенье
export const weekdayIndex = (key) => (fromKey(key).getDay() + 6) % 7

export const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
export const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

export const formatDay = (key) =>
  fromKey(key).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })

export const formatFullDay = (key) =>
  fromKey(key).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })

export function plural(n, one, few, many) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}

export const votesLabel = (n) => `${n} ${plural(n, 'голос', 'голоса', 'голосов')}`
