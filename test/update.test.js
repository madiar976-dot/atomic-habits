import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isOutdated } from '../src/lib/update.js'

const html = '<script type="module" src="./assets/index-NEW_1.js"></script>'
test('старая версия распознаётся', () => {
  assert.equal(isOutdated(html, 'https://a.b/c/assets/index-OLD-2.js'), true)
})
test('та же версия, режим разработки и чужая страница — не повод обновляться', () => {
  assert.equal(isOutdated(html, 'https://a.b/c/assets/index-NEW_1.js'), false)
  assert.equal(isOutdated(html, 'http://localhost:5190/src/main.jsx'), false)
  assert.equal(isOutdated(html, undefined), false)
  assert.equal(isOutdated('<h1>Вход в Wi-Fi</h1>', 'https://a.b/c/assets/index-OLD-2.js'), false)
})
