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

test('рассылка целиком: вовремя, один раз, только своим, сбой поиска не мешает вечеру', () => {
  const S = (v) => ({ stringValue: v })
  const root = 'projects/p/databases/(default)/documents/users/'
  const device = (u, over = {}) => ({ name: root + u + '/devices/d', fields: { token: S('t-' + u), time: S('20:00'), timeZone: S('Z'), lastSent: S(Y), ...over } })
  const doc = (u, id, over = {}) => ({ name: root + u + '/habits/' + id, fields: { name: S(id), createdAt: S('2026-12-01'), log: { mapValue: { fields: { [Y]: S('full') } } }, ...over } })
  const run = (clock, { failSearch = false, devices, due }) => {
    const pushes = []
    const reply = (code, data) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(data) })
    const c = vm.createContext({
      console: { error() {} },
      ScriptApp: { getOAuthToken: () => '' },
      Utilities: { formatDate: (_, __, f) => (f === 'HH:mm' ? clock : T) },
      UrlFetchApp: { fetch(url, o) {
        const body = o.payload && JSON.parse(o.payload)
        if (url.includes('messages:send')) { pushes.push([body.message.token, body.message.data.title]); return reply(200, {}) }
        if (url.includes(':runQuery')) {
          if (body.structuredQuery.from[0].collectionId === 'devices') return reply(200, devices.map((document) => ({ document })))
          return failSearch ? reply(400, {}) : reply(200, due.length ? due.map((document) => ({ document })) : [{ readTime: '' }])
        }
        if (o.method === 'get') return reply(200, { documents: [doc('u1', 'Чтение')] })
        const d = devices.find((x) => url.includes(x.name)); Object.assign(d.fields, body.fields); return reply(200, {})
      } },
    })
    vm.runInContext(readFileSync(new URL('../reminders/Code.gs', import.meta.url), 'utf8'), c)
    c.sendReminders()
    return pushes
  }
  const devices = [device('u1'), device('u2')]
  const due = [doc('u1', 'Чтение')]
  assert.deepEqual(run('08:00', { devices, due }), [['t-u1', 'Чтение']])
  assert.deepEqual(run('08:05', { devices, due }), [])
  assert.deepEqual(run('20:01', { devices: [device('u1')], due: [], failSearch: true }), [['t-u1', 'Остались привычки на сегодня']])
})
