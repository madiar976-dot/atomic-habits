import test from 'node:test'
import assert from 'node:assert/strict'
import {
  countVotes, dayStats, isArchived, isAtRisk, isOpen, isPlanned, milestone, monthSummary, nextMonth, offArchived,
  offRestored, prevMonth, streaks, weekProgress, weekSummary,
} from '../src/lib/schedule.js'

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
  assert.deepEqual(dayStats(list, D(27), D(28)), { done: 2, total: 2 })
})

test('итог недели', () => {
  const s = weekSummary([h([15, 21, 22, 23]), h([21], { name: 'Б', days: '02' })], D(27), D(27))
  assert.equal(s.from, D(21))
  assert.equal(s.votes, 4)
  assert.equal(s.before, 1)
  assert.deepEqual(s.rows.map((r) => [r.done, r.total]), [[3, 6], [1, 2]]) // сегодня ещё не пропуск
  assert.equal(weekSummary([h([28])], D(28), D(28)).weakest, undefined)
})

test('несколько раз в неделю: обязателен только последний шанс', () => {
  const w = { perWeek: 3 }
  assert.equal(isPlanned(h([], w), D(21)), false)
  assert.equal(isPlanned(h([], w), D(24)), false)
  assert.equal(isPlanned(h([], w), D(25)), true) // осталось три дня на три раза
  assert.equal(isPlanned(h([21, 22], w), D(26)), false)
  assert.equal(isPlanned(h([21, 22], w), D(27)), true)
  assert.equal(isPlanned(h([21, 22, 23], w), D(27)), false)
  assert.equal(isOpen(h([21], w), D(22)), true)
  assert.equal(isOpen(h([21, 22, 23], w), D(24)), false)
  assert.deepEqual(weekProgress(h([], { ...w, createdAt: D(26) }), D(27)), { done: 0, goal: 2 }) // начали в субботу
  assert.deepEqual(streaks(h([14, 15, 16, 21, 23, 25], w), D(28)), { current: 2, best: 2 })
  assert.deepEqual(streaks(h([7, 8, 9, 14, 21, 23, 25], w), D(28)), { current: 1, best: 1 })
  const row = weekSummary([h([21], w)], D(27), D(28)).rows[0]
  assert.deepEqual([row.done, row.total, row.missed], [1, 3, 2])
  assert.deepEqual(dayStats([h([], w)], D(21), D(28)), { done: 0, total: 0 })
})

test('вредная привычка: чистые дни считаются сами, срыв сбрасывает серию', () => {
  const q = { kind: 'quit', createdAt: D(20), log: { [D(24)]: 'slip' } }
  assert.equal(countVotes(h([], q), D(28)), 7) // 20–27 без одного срыва, сегодня ещё идёт
  assert.deepEqual(streaks(h([], q), D(28)), { current: 3, best: 4 })
  assert.equal(isAtRisk(h([], q), D(25)), true)
  assert.equal(isAtRisk(h([], q), D(24)), false)
  assert.equal(isOpen(h([], q), D(28)), false)
  assert.deepEqual(dayStats([h([], q)], D(28), D(28)), { done: 0, total: 0 })
  assert.deepEqual(dayStats([h([], q)], D(24), D(28)), { done: 0, total: 1 })
  assert.equal(milestone(h([], { ...q, log: {}, createdAt: D(21) }), D(28)), 7)
})

test('архив не считается пропуском, возврат продолжает серию', () => {
  const a = h([20, 21], { createdAt: D(20) })
  a.off = offArchived(a, D(22))
  assert.equal(isArchived(a), true)
  assert.equal(isPlanned(a, D(23)), false)
  a.off = offRestored(a, D(27))
  assert.equal(a.off, `${D(22)}:${D(27)}`)
  assert.equal(isArchived(a), false)
  assert.equal(isPlanned(a, D(26)), false)
  assert.equal(isPlanned(a, D(27)), true)
  assert.deepEqual(streaks(a, D(27)), { current: 2, best: 2 })
  assert.equal(offRestored({ off: offArchived({}, D(27)) }, D(27)), '') // передумали в тот же день
  assert.equal(offRestored({ off: offArchived(a, D(28)) }, '2026-12-30'), `${D(22)}:${D(27)},${D(28)}:2026-12-30`)
  assert.equal(countVotes(h([], { kind: 'quit', createdAt: D(20), off: `${D(22)}:${D(27)}` }), D(28)), 3)
})

test('веха видна в день, когда достигнута', () => {
  assert.equal(milestone(h([21, 22, 23, 24, 25, 26, 27]), D(27)), 7)
  assert.equal(milestone(h([21, 22, 23, 24, 25, 26, 27]), D(28)), undefined)
})

test('итог месяца', () => {
  assert.equal(prevMonth('2027-01'), '2026-12')
  assert.equal(nextMonth('2026-12'), '2027-01')
  assert.equal(nextMonth('2027-02'), '2027-03')
  const days = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'))
  const good = h(days)
  const bad = h([], { id: 'b', name: 'Б', log: { '2026-12-05': 'mini', '2026-11-30': 'full' } })
  const s = monthSummary([bad, good], '2026-12', '2027-01-01')
  assert.deepEqual([s.votes, s.before, s.rows.map((r) => [r.name, r.done, r.total])], [32, 1, [['А', 31, 31], ['Б', 1, 31]]])
  assert.deepEqual([s.strong.length, s.weak.length], [1, 1])
  assert.equal(monthSummary([good], '2026-12', D(28)).before, 0) // незаконченный месяц не сравниваем
})
