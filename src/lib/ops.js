// Каждое изменение — маленькая операция: её можно применить и локально, и в облаке.
// { type: 'mark', id, day, value } value: 'full' | 'mini' | null
// { type: 'create', habit } | { type: 'edit', id, fields } | { type: 'remove', id }
export function applyOp(habits, op) {
  switch (op.type) {
    case 'create':
      return [...habits, op.habit]
    case 'remove':
      return habits.filter((h) => h.id !== op.id)
    case 'edit':
      return habits.map((h) => (h.id === op.id ? { ...h, ...op.fields } : h))
    case 'mark':
      return habits.map((h) => {
        if (h.id !== op.id) return h
        const log = { ...h.log }
        if (op.value) log[op.day] = op.value
        else delete log[op.day]
        return { ...h, log }
      })
    default:
      return habits
  }
}
