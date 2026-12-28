import { addDays } from './dates.js'

const sameKey = (h) => `${h.kind ?? ''}|${h.name}|${h.identity}`.trim().toLowerCase()

// У примеров первые шесть дней истории придуманы, настоящие отметки начинаются с дня установки
export function ownLog(habit) {
  if (!habit.isExample) return habit.log
  const installed = addDays(habit.createdAt, 6)
  return Object.fromEntries(Object.entries(habit.log).filter(([day]) => day >= installed))
}

// Отметки, которых нет в облаке; полная версия важнее мини-версии
function missingMarks(cloudLog, localLog) {
  return Object.fromEntries(
    Object.entries(localLog).filter(
      ([day, value]) => !cloudLog[day] || (cloudLog[day] === 'mini' && value === 'full'),
    ),
  )
}

/**
 * Что отправить в облако при входе на устройстве.
 * Возвращает { create: [привычка], marks: [{ id, log }] }; из облака ничего не удаляется.
 */
export function planFirstSync(local, cloud, uid) {
  const byId = new Map(cloud.map((h) => [h.id, h]))
  const byKey = new Map(cloud.map((h) => [sameKey(h), h]))
  const plan = { create: [], marks: [] }

  for (const habit of local) {
    // Копия из другого аккаунта: чужое не переносим
    if (habit.syncedBy && habit.syncedBy !== uid) continue
    const match = byId.get(habit.id) ?? byKey.get(sameKey(habit))
    if (match) {
      const log = missingMarks(match.log, match.id === habit.id ? habit.log : ownLog(habit))
      if (Object.keys(log).length) plan.marks.push({ id: match.id, log })
      continue
    }
    // Уже была в этом облаке, а теперь её нет — удалена на другом устройстве
    if (habit.syncedBy === uid) continue
    // Нетронутый пример не добавляем к уже существующему списку
    if (cloud.length && habit.isExample && !Object.keys(ownLog(habit)).length) continue
    plan.create.push(habit)
  }
  return plan
}
