import test from 'node:test'
import assert from 'node:assert/strict'
import { describeDraft, describeHabit, parseDraft } from '../src/lib/advicePrompt.js'

const base = { id: 'a', name: 'Чтение', identity: 'читает', createdAt: '2026-12-20', log: {}, syncedBy: 'uid-1', order: 1 }
const T = '2026-12-28'
const DAYS = 'последние 14 дней'

test('в ИИ не уходят служебные данные и придуманные отметки примеров', () => {
  const text = describeHabit({ ...base, isExample: true, log: { '2026-12-21': 'full', [T]: 'full' } }, T)
  assert.doesNotMatch(text, /uid-1|syncedBy|"id"/)
  assert.deepEqual(JSON.parse(text)[DAYS], ['Пн 12-28: сделано'])
})

test('пропуски, свободные дни и срывы', () => {
  const plain = JSON.parse(describeHabit({ ...base, createdAt: '2026-12-25', days: '46', log: { '2026-12-25': 'mini' } }, T))
  assert.deepEqual(plain[DAYS], ['Пт 12-25: версия на 2 минуты', 'Вс 12-27: пропуск', 'Пн 12-28: сегодня ещё не отмечено'])
  assert.equal(plain['расписание'], 'Пт, Вс')
  const quit = JSON.parse(describeHabit({ ...base, kind: 'quit', createdAt: '2026-12-26', log: { '2026-12-27': 'slip' } }, T))
  assert.deepEqual(quit[DAYS], ['Сб 12-26: без срыва', 'Вс 12-27: срыв'])
})

test('новая привычка: что уходит в ИИ и как читается ответ', () => {
  assert.deepEqual(JSON.parse(describeDraft({ name: 'Бег', kind: '' })), { 'вид': 'полезная привычка', 'название': 'Бег' })
  assert.deepEqual(
    parseDraft('{"identity":"Я — человек, который бегает.","trigger":"После того как я проснусь","mini":" Надеть кроссовки ","x":1}', ''),
    { identity: 'бегает', trigger: 'проснусь', mini: 'Надеть кроссовки' },
  )
  assert.deepEqual(parseDraft('{"identity":5,"trigger":" Скука ","mini":""}', 'quit'), { trigger: 'Скука' })
  assert.throws(() => parseDraft('{}', ''), /empty/)
  assert.equal(parseDraft(JSON.stringify({ mini: 'а'.repeat(500) }), '').mini.length, 120)
})
