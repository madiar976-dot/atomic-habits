import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'

const ctx = vm.createContext({})
vm.runInContext(readFileSync(new URL('../reminders/Code.gs', import.meta.url), 'utf8'), ctx)
const h = (name, log = {}, createdAt = '2026-12-01', over = {}) => ({ name, log, createdAt, ...over })
const [T, Y] = ['2026-12-26', '2026-12-25']

test('время напоминания', () => {
  assert.equal(ctx.isDue('20:00', '', T, '19:59'), false)
  assert.equal(ctx.isDue('20:00', Y, T, '20:00'), true)
  assert.equal(ctx.isDue('20:00', T, T, '20:05'), false)
})

test('всё отмечено — молчим', () => {
  assert.equal(ctx.buildMessage([h('А', { [T]: {} })], T), null)
  assert.equal(ctx.buildMessage([], T), null)
})

test('вчерашний пропуск важнее', () => {
  const m = ctx.buildMessage([h('А', { [Y]: {} }), h('Б')], T)
  assert.equal(m.title, 'Не прерывай цепочку сегодня')
  assert.match(m.body, /^Б\./)
})

test('новая привычка не считается пропущенной', () => {
  assert.equal(ctx.buildMessage([h('А', {}, T)], T).title, 'Остались привычки на сегодня')
})

test('время привычки: окно, повтор, день не по плану', () => {
  assert.equal(ctx.windowStart('08:10'), '07:50')
  assert.equal(ctx.windowStart('00:05'), '00:00')
  assert.deepEqual([...ctx.sentToday(T + '|a,b', T)], ['a', 'b'])
  assert.equal(ctx.sentToday(Y + '|a,b', T).length, 0)
  assert.equal(ctx.sentToday(undefined, T).length, 0)
  const habit = h('Чтение', { [Y]: {} }, undefined, { mini: 'Одна страница' })
  assert.equal(ctx.habitMessage(habit, T).body, 'Нет сил? Одна страница.')
  assert.equal(ctx.habitMessage({ ...habit, log: { [T]: {} } }, T), null)
  assert.equal(ctx.habitMessage({ ...habit, days: '0' }, T), null) // суббота
  assert.equal(ctx.buildMessage([{ ...habit, days: '0' }], T), null)
})

test('правило цепочки совпадает с приложением', async () => {
  const app = await import('../src/lib/schedule.js')
  for (let n = 0; n < 400; n++) {
    const log = {}
    for (let d = 14; d <= 28; d++) if ((n * 7919 + d * 104729) % 5 < 2) log['2026-12-' + d] = 'full'
    const habit = h('А', log, '2026-12-' + (14 + (n % 13)), { days: ['', '024', '56', '3', '0135'][n % 5] })
    const day = '2026-12-' + (20 + (n % 9))
    assert.equal(ctx.isAtRisk(habit, day), app.isAtRisk(habit, day), JSON.stringify([habit, day]))
  }
})

test('итог недели приходит только в воскресенье', () => {
  const list = [h('А', { '2026-12-21': {}, '2026-12-27': {}, '2026-12-20': {} })]
  assert.equal(ctx.weekMessage(list, T), null)
  assert.equal(ctx.weekMessage(list, '2026-12-27').title, 'Итог недели: 2 голоса')
  assert.equal(ctx.weekMessage([h('А')], '2026-12-27'), null)
})
