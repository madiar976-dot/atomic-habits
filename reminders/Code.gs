// Рассылка напоминаний. Работает в Google Apps Script от имени владельца проекта Firebase.
// Установка: один раз запустить install(), дальше sendReminders() вызывается каждые 5 минут.
var PROJECT = 'atomnye-privychki-3633'
var ROOT = 'projects/' + PROJECT + '/databases/(default)/documents'
var FIRESTORE = 'https://firestore.googleapis.com/v1/'

function install() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sendReminders') ScriptApp.deleteTrigger(t)
  })
  ScriptApp.newTrigger('sendReminders').timeBased().everyMinutes(5).create()
  sendReminders()
}

function call(url, method, body) {
  var res = UrlFetchApp.fetch(url, {
    method: method,
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': PROJECT },
    payload: body ? JSON.stringify(body) : undefined,
    muteHttpExceptions: true,
  })
  return { code: res.getResponseCode(), data: JSON.parse(res.getContentText() || '{}') }
}

function must(res) {
  if (res.code !== 200) throw new Error(res.code + ': ' + JSON.stringify(res.data).slice(0, 500))
  return res.data
}

function sendReminders() {
  var rows = must(call(FIRESTORE + ROOT + ':runQuery', 'post', {
    structuredQuery: { from: [{ collectionId: 'devices', allDescendants: true }] },
  }))
  rows.forEach(function (row) {
    if (!row.document) return
    try {
      remind(row.document, new Date())
    } catch (e) {
      // Ошибка одного устройства не должна мешать остальным
      console.error(e)
    }
  })
}

function remind(device, now) {
  var f = device.fields
  var tz = f.timeZone.stringValue
  var today = Utilities.formatDate(now, tz, 'yyyy-MM-dd')
  if (!isDue(f.time.stringValue, f.lastSent.stringValue, today, Utilities.formatDate(now, tz, 'HH:mm'))) return

  var user = device.name.split('/devices/')[0]
  var habits = (must(call(FIRESTORE + user + '/habits?pageSize=300', 'get')).documents || []).map(readHabit)
  var yesterday = Utilities.formatDate(new Date(now.getTime() - 24 * 3600 * 1000), tz, 'yyyy-MM-dd')
  var message = buildMessage(habits, today, yesterday)

  if (message) {
    var res = call('https://fcm.googleapis.com/v1/projects/' + PROJECT + '/messages:send', 'post', {
      message: { token: f.token.stringValue, data: message, webpush: { headers: { Urgency: 'high', TTL: '14400' } } },
    })
    if (res.code === 404) {
      // Приложение удалено или уведомления отозваны
      must(call(FIRESTORE + device.name, 'delete'))
      return
    }
    must(res)
  }
  must(call(FIRESTORE + device.name + '?updateMask.fieldPaths=lastSent&currentDocument.exists=true', 'patch', {
    fields: { lastSent: { stringValue: today } },
  }))
}

function isDue(time, lastSent, today, clock) {
  return lastSent !== today && clock >= time
}

function readHabit(doc) {
  var f = doc.fields
  return {
    name: f.name.stringValue,
    createdAt: f.createdAt.stringValue,
    log: (f.log && f.log.mapValue && f.log.mapValue.fields) || {},
  }
}

// null, если напоминать не о чем
function buildMessage(habits, today, yesterday) {
  var left = habits.filter(function (h) { return !h.log[today] })
  if (!left.length) return null
  var risk = left.filter(function (h) { return h.createdAt <= yesterday && !h.log[yesterday] })
  var list = risk.length ? risk : left
  var names = list.slice(0, 3).map(function (h) { return h.name }).join(', ')
  if (list.length > 3) names += ' и ещё ' + (list.length - 3)
  return {
    title: risk.length ? 'Не прерывай цепочку сегодня' : 'Остались привычки на сегодня',
    body: names + '. Нет сил? Хватит и двух минут.',
  }
}
