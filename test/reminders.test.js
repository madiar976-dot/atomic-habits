import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'

const ctx = vm.createContext({})
vm.runInContext(readFileSync(new URL('../reminders/Code.gs', import.meta.url), 'utf8'), ctx)
const h = (name, log = {}, createdAt = '2026-12-01') => ({ name, log, createdAt })
const [T, Y] = ['2026-12-26', '2026-12-25']

test('время напоминания', () => {
  assert.equal(ctx.isDue('20:00', '', T, '19:59'), false)
  assert.equal(ctx.isDue('20:00', Y, T, '20:00'), true)
  assert.equal(ctx.isDue('20:00', T, T, '20:05'), false)
})

test('всё отмечено — молчим', () => {
  assert.equal(ctx.buildMessage([h('А', { [T]: {} })], T, Y), null)
  assert.equal(ctx.buildMessage([], T, Y), null)
})

test('вчерашний пропуск важнее', () => {
  const m = ctx.buildMessage([h('А', { [Y]: {} }), h('Б')], T, Y)
  assert.equal(m.title, 'Не прерывай цепочку сегодня')
  assert.match(m.body, /^Б\./)
})

test('новая привычка не считается пропущенной', () => {
  assert.equal(ctx.buildMessage([h('А', {}, T)], T, Y).title, 'Остались привычки на сегодня')
})
