import test from 'node:test'
import assert from 'node:assert/strict'
import { dayStats, isAtRisk, streaks, weekSummary } from '../src/lib/schedule.js'

// 2026-12-28 — понедельник
const h = (log, over = {}) => ({ id: 'a', name: 'А', createdAt: '2026-12-01', log: Object.fromEntries(log.map((d) => [`2026-12-${d}`, 'full'])), ...over })
const D = (d) => `2026-12-${d}`

test('риск: только после пропущенного планового дня', () => {
  assert.equal(isAtRisk(h([26]), D(28)), true)
  assert.equal(isAtRisk(h([27]), D(28)), false)
  assert.equal(isAtRisk(h([], { createdAt: D(28) }), D(28)), false)
  assert.equal(isAtRisk(h([28]), D(28)), false)
  const mwf = { days: '024' }
  assert.equal(isAtRisk(h([25], mwf), D(28)), false) // пятница сделана, выходные свободны
  assert.equal(isAtRisk(h([23], mwf), D(28)), true)
  assert.equal(isAtRisk(h([23, 26], mwf), D(28)), false) // пропуск закрыт в субботу
  assert.equal(isAtRisk(h([], mwf), D(27)), false) // воскресенье не по плану
  assert.equal(isAtRisk(h([], { days: '0' }), D(28)), true) // раз в неделю
})

test('серия: свободные дни и сегодня её не прерывают', () => {
  assert.deepEqual(streaks(h([]), D(28)), { current: 0, best: 0 })
  assert.deepEqual(streaks(h([25, 26, 27]), D(28)), { current: 3, best: 3 })
  assert.deepEqual(streaks(h([20, 21, 22, 23, 27, 28]), D(28)), { current: 2, best: 4 })
  assert.deepEqual(streaks(h([21, 23, 25], { days: '024' }), D(28)), { current: 3, best: 3 })
  assert.deepEqual(streaks(h([25]), D(28)), { current: 0, best: 1 })
})

test('в счёт дня идут плановые привычки и лишние отметки', () => {
  const list = [h([27]), h([], { days: '0' }), h([27], { days: '0' })]
  assert.deepEqual(dayStats(list, D(27)), { done: 2, total: 2 })
})

test('итог недели', () => {
  const s = weekSummary([h([15, 21, 22, 23]), h([21], { name: 'Б', days: '02' })], D(27), D(27))
  assert.equal(s.from, D(21))
  assert.equal(s.votes, 4)
  assert.equal(s.before, 1)
  assert.deepEqual(s.rows.map((r) => [r.done, r.total]), [[3, 6], [1, 2]]) // сегодня ещё не пропуск
  assert.equal(weekSummary([h([28])], D(28), D(28)).weakest, undefined)
})
