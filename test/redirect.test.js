import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildAuthUrl, parseReturn } from '../src/lib/redirect.js'

const pending = { state: 's1', nonce: 'n1', at: 1000 }
const token = (nonce) => `h.${Buffer.from(JSON.stringify({ nonce, name: 'Имя' })).toString('base64url')}.s`
const hash = (o) => `#${new URLSearchParams(o)}`

test('обычное открытие — не возврат', () => {
  assert.equal(parseReturn('', pending, 1001), null)
  assert.equal(parseReturn('#stats', pending, 1001), null)
})
test('верный ответ принимается', () => {
  assert.deepEqual(parseReturn(hash({ state: 's1', id_token: token('n1') }), pending, 1001), { idToken: token('n1') })
})
test('чужой, старый или неначатый вход отклоняется', () => {
  const stale = { error: 'redirect/stale' }
  assert.deepEqual(parseReturn(hash({ state: 'x', id_token: token('n1') }), pending, 1001), stale)
  assert.deepEqual(parseReturn(hash({ state: 's1', id_token: token('x') }), pending, 1001), stale)
  assert.deepEqual(parseReturn(hash({ state: 's1', id_token: token('n1') }), null, 1001), stale)
  assert.deepEqual(parseReturn(hash({ state: 's1', id_token: token('n1') }), pending, 1e9), stale)
})
test('отказ в окне Google', () => {
  assert.deepEqual(parseReturn(hash({ state: 's1', error: 'access_denied' }), pending, 1001), { error: 'auth/popup-closed-by-user' })
})
test('адрес входа', () => {
  const p = new URL(buildAuthUrl({ redirectUri: 'https://a.b/c/', state: 's', nonce: 'n' })).searchParams
  assert.equal(p.get('redirect_uri'), 'https://a.b/c/')
  assert.equal(p.get('response_type'), 'id_token')
})
