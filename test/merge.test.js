import test from 'node:test'
import assert from 'node:assert/strict'
import { planFirstSync } from '../src/lib/merge.js'
import { applyOp } from '../src/lib/ops.js'

const habit = (id, over = {}) => ({ id, name: id, identity: 'x', createdAt: '2026-12-20', log: {}, ...over })
const example = (id, log = {}) =>
  habit(id, { name: 'Читать', isExample: true, log: { '2026-12-20': 'full', '2026-12-25': 'full', ...log } })

test('пустое облако получает всё, включая примеры', () => {
  const plan = planFirstSync([habit('a'), example('e')], [], 'u')
  assert.deepEqual(plan.create.map((h) => h.id), ['a', 'e'])
})

test('нетронутые примеры второго устройства не дублируются', () => {
  assert.deepEqual(planFirstSync([example('e2')], [habit('a')], 'u'), { create: [], marks: [] })
})

test('из совпавшего примера переносятся только настоящие отметки', () => {
  const plan = planFirstSync([example('e2', { '2026-12-26': 'full' })], [{ ...example('e1'), log: {} }], 'u')
  assert.deepEqual(plan, { create: [], marks: [{ id: 'e1', log: { '2026-12-26': 'full' } }] })
})

test('полная версия побеждает мини, но не наоборот', () => {
  const local = habit('a', { log: { d1: 'full', d2: 'mini', d3: 'mini' } })
  const cloud = habit('a', { log: { d1: 'mini', d2: 'full' } })
  assert.deepEqual(planFirstSync([local], [cloud], 'u').marks, [{ id: 'a', log: { d1: 'full', d3: 'mini' } }])
})

test('удалённое на другом устройстве не воскресает, чужой аккаунт не смешивается', () => {
  const plan = planFirstSync([habit('a', { syncedBy: 'u' }), habit('b', { syncedBy: 'other' })], [], 'u')
  assert.deepEqual(plan, { create: [], marks: [] })
})

test('операции', () => {
  let list = applyOp([], { type: 'create', habit: habit('a') })
  list = applyOp(list, { type: 'mark', id: 'a', day: 'd', value: 'mini' })
  assert.equal(list[0].log.d, 'mini')
  list = applyOp(list, { type: 'mark', id: 'a', day: 'd', value: null })
  assert.deepEqual(list[0].log, {})
  assert.deepEqual(applyOp(list, { type: 'remove', id: 'a' }), [])
})
