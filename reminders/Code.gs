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

function query(structuredQuery) {
  return must(call(FIRESTORE + ROOT + ':runQuery', 'post', { structuredQuery: structuredQuery }))
    .filter(function (row) { return row.document })
    .map(function (row) { return row.document })
}

function sendReminders() {
  var now = new Date()
  var dueByZone = {}
  query({ from: [{ collectionId: 'devices', allDescendants: true }] }).forEach(function (device) {
    try {
      var tz = device.fields.timeZone.stringValue
      // Привычки со своим временем ищем одним запросом на часовой пояс
      if (!dueByZone[tz]) {
        dueByZone[tz] = [] // сбой этого поиска не должен отменять вечернее напоминание
        try {
          dueByZone[tz] = dueHabits(Utilities.formatDate(now, tz, 'HH:mm'))
        } catch (e) {
          console.error(e)
        }
      }
      remind(device, now, dueByZone[tz])
    } catch (e) {
      // Ошибка одного устройства не должна мешать остальным
      console.error(e)
    }
  })
}

// Документы привычек, время которых наступило за последние WINDOW минут
function dueHabits(clock) {
  var field = { fieldPath: 'remindAt' }
  return query({
    from: [{ collectionId: 'habits', allDescendants: true }],
    where: { compositeFilter: { op: 'AND', filters: [
      { fieldFilter: { field: field, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: windowStart(clock) } } },
      { fieldFilter: { field: field, op: 'LESS_THAN_OR_EQUAL', value: { stringValue: clock } } },
    ] } },
  })
}

function remind(device, now, due) {
  var f = device.fields
  var tz = f.timeZone.stringValue
  var today = Utilities.formatDate(now, tz, 'yyyy-MM-dd')
  var user = device.name.split('/devices/')[0]

  // 1. Привычки со своим временем
  var sent = sentToday(f.sent && f.sent.stringValue, today)
  var fresh = due.filter(function (doc) {
    return doc.name.indexOf(user + '/habits/') === 0 && sent.indexOf(idOf(doc)) < 0
  })
  for (var i = 0; i < fresh.length; i++) {
    var message = habitMessage(readHabit(fresh[i]), today)
    if (message && !push(device, message)) return
    sent.push(idOf(fresh[i]))
  }
  if (fresh.length) save(device, 'sent', today + '|' + sent.join(','))

  // 2. Общее вечернее напоминание, в воскресенье — итог недели
  if (!isDue(f.time.stringValue, f.lastSent.stringValue, today, Utilities.formatDate(now, tz, 'HH:mm'))) return
  var habits = (must(call(FIRESTORE + user + '/habits?pageSize=300', 'get')).documents || []).map(readHabit)
  var evening = weekMessage(habits, today) || buildMessage(habits, today)
  if (evening && !push(device, evening)) return
  save(device, 'lastSent', today)
}

// false — подписка больше не действует, устройство удалено из рассылки
function push(device, message) {
  var res = call('https://fcm.googleapis.com/v1/projects/' + PROJECT + '/messages:send', 'post', {
    message: { token: device.fields.token.stringValue, data: message, webpush: { headers: { Urgency: 'high', TTL: '14400' } } },
  })
  if (res.code === 404) {
    must(call(FIRESTORE + device.name, 'delete'))
    return false
  }
  must(res)
  return true
}

function save(device, field, value) {
  var fields = {}
  fields[field] = { stringValue: value }
  must(call(FIRESTORE + device.name + '?updateMask.fieldPaths=' + field + '&currentDocument.exists=true', 'patch', { fields: fields }))
}

// ---- Дальше только расчёты, их проверяет test/reminders.test.js

var WINDOW = 20

function windowStart(clock) {
  var minutes = Math.max(0, Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3)) - WINDOW)
  return ('0' + Math.floor(minutes / 60)).slice(-2) + ':' + ('0' + (minutes % 60)).slice(-2)
}

function isDue(time, lastSent, today, clock) {
  return lastSent !== today && clock >= time
}

// 'ГГГГ-ММ-ДД|id,id' → какие привычки сегодня уже напомнили
function sentToday(value, today) {
  var parts = (value || '').split('|')
  return parts[0] === today && parts[1] ? parts[1].split(',') : []
}

function idOf(doc) {
  return doc.name.split('/').pop()
}

function readHabit(doc) {
  var f = doc.fields
  var text = function (key) { return (f[key] && f[key].stringValue) || '' }
  var marks = (f.log && f.log.mapValue && f.log.mapValue.fields) || {}
  var log = {}
  Object.keys(marks).forEach(function (day) { log[day] = marks[day].stringValue })
  return {
    name: text('name'),
    trigger: text('trigger'),
    mini: text('mini'),
    days: text('days'),
    createdAt: text('createdAt'),
    kind: text('kind'),
    off: text('off'),
    perWeek: Number((f.perWeek && f.perWeek.integerValue) || 0),
    log: log,
  }
}

function addDays(day, n) {
  return new Date(Date.parse(day + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10)
}

// 0 — понедельник
function weekday(day) {
  return (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7
}

// Правила ниже те же, что в src/lib/schedule.js

function isActive(h, day) {
  if (day < h.createdAt) return false
  return !(h.off || '').split(',').some(function (range) {
    var ends = range.split(':')
    return ends[0] && ends[0] <= day && (!ends[1] || day < ends[1])
  })
}

function weekOf(day) {
  var monday = addDays(day, -weekday(day))
  return [0, 1, 2, 3, 4, 5, 6].map(function (i) { return addDays(monday, i) })
}

function weekProgress(h, day) {
  var days = weekOf(day)
  var available = days.filter(function (d) { return h.log[d] || isActive(h, d) }).length
  return { done: days.filter(function (d) { return h.log[d] }).length, goal: Math.min(h.perWeek, available) }
}

function isPlanned(h, day) {
  if (!isActive(h, day)) return false
  if (!h.perWeek) return !h.days || h.days.indexOf(String(weekday(day))) >= 0
  var days = weekOf(day)
  var before = days.filter(function (d) { return d < day && h.log[d] }).length
  var left = days.filter(function (d) { return d >= day && isActive(h, d) }).length
  var need = weekProgress(h, day).goal - before
  return need > 0 && need >= left
}

function isDone(h, day, today) {
  return h.kind === 'quit' ? day < today && isActive(h, day) && h.log[day] !== 'slip' : Boolean(h.log[day])
}

function isOpen(h, today) {
  if (h.kind === 'quit' || h.log[today]) return false
  if (!h.perWeek) return isPlanned(h, today)
  var week = weekProgress(h, today)
  return isActive(h, today) && week.done < week.goal
}

function isAtRisk(h, today) {
  if (h.kind === 'quit') return isActive(h, today) && !h.log[today] && h.log[addDays(today, -1)] === 'slip'
  if (h.log[today] || !isPlanned(h, today)) return false
  for (var ago = 1; ago <= 7; ago++) {
    var day = addDays(today, -ago)
    if (day < h.createdAt || h.log[day]) return false
    if (isPlanned(h, day)) return true
  }
  return false
}

function leftToday(habits, today) {
  return habits.filter(function (h) { return h.kind !== 'quit' && !h.log[today] && isPlanned(h, today) })
}

function namesOf(list) {
  var names = list.slice(0, 3).map(function (h) { return h.name }).join(', ')
  return list.length > 3 ? names + ' и ещё ' + (list.length - 3) : names
}

// null, если напоминать не о чем
function habitMessage(h, today) {
  var tag = 'habit-' + h.name
  if (h.kind === 'quit') {
    if (h.log[today] || !isActive(h, today)) return null
    return {
      title: h.name,
      body: (isAtRisk(h, today) ? 'Вчера был срыв. Сегодня не повторяем. ' : 'Сегодня держимся. ') + (h.mini ? 'Вместо этого: ' + h.mini + '.' : ''),
      tag: tag,
    }
  }
  if (!isOpen(h, today)) return null
  var mini = h.mini ? 'Нет сил? ' + h.mini + '.' : 'Нет сил? Хватит и двух минут.'
  return { title: h.name, body: (isAtRisk(h, today) ? 'Не прерывай цепочку сегодня. ' : '') + mini, tag: tag }
}

function buildMessage(habits, today) {
  var left = leftToday(habits, today)
  if (!left.length) return null
  var risk = left.filter(function (h) { return isAtRisk(h, today) })
  return {
    title: risk.length ? 'Не прерывай цепочку сегодня' : 'Остались привычки на сегодня',
    body: namesOf(risk.length ? risk : left) + '. Нет сил? Хватит и двух минут.',
  }
}

// Только в воскресенье и только если на неделе были отметки
function weekMessage(habits, today) {
  if (weekday(today) !== 6) return null
  var votes = 0
  for (var ago = 0; ago < 7; ago++) {
    var day = addDays(today, -ago)
    votes += habits.filter(function (h) { return isDone(h, day, today) }).length
  }
  if (!votes) return null
  var left = leftToday(habits, today)
  return {
    title: 'Итог недели: ' + votes + ' ' + plural(votes, 'голос', 'голоса', 'голосов'),
    body: left.length ? 'На сегодня ещё осталось: ' + namesOf(left) + '.' : 'На сегодня всё выполнено. Посмотрите, как прошла неделя.',
  }
}

function plural(n, one, few, many) {
  if (n % 10 === 1 && n % 100 !== 11) return one
  if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return few
  return many
}
