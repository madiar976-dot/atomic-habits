import { useEffect, useState } from 'react'
import { BarChart3, CalendarCheck, Plus, TriangleAlert } from 'lucide-react'
import { toKey } from './lib/dates.js'
import { loadHabits, newId, saveHabits, subscribeHabits } from './lib/habits.js'
import Today from './components/Today.jsx'
import Stats from './components/Stats.jsx'
import HabitModal from './components/HabitModal.jsx'

// Текущий день; обновляется, если приложение осталось открытым после полуночи
function useToday() {
  const [today, setToday] = useState(() => toKey(new Date()))
  useEffect(() => {
    const update = () => setToday(toKey(new Date()))
    const timer = setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return today
}

const TABS = [
  { id: 'today', label: 'Сегодня', Icon: CalendarCheck },
  { id: 'stats', label: 'Статистика', Icon: BarChart3 },
]

export default function App() {
  const today = useToday()
  const [habits, setHabits] = useState(() => loadHabits(today))
  const [tab, setTab] = useState('today')
  const [editing, setEditing] = useState(null) // null | 'new' | привычка
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => setSaveFailed(!saveHabits(habits)), [habits])
  useEffect(() => subscribeHabits(setHabits), [])

  // type: 'full' | 'mini' | null (снять отметку)
  const mark = (id, type) =>
    setHabits((list) =>
      list.map((h) => {
        if (h.id !== id) return h
        const log = { ...h.log }
        if (type) log[today] = type
        else delete log[today]
        return { ...h, log }
      }),
    )

  const submit = (fields) => {
    setHabits((list) =>
      editing === 'new'
        ? [...list, { id: newId(), createdAt: today, log: {}, ...fields }]
        : list.map((h) => (h.id === editing.id ? { ...h, ...fields } : h)),
    )
    setEditing(null)
    setTab('today')
  }

  const remove = (id) => {
    setHabits((list) => list.filter((h) => h.id !== id))
    setEditing(null)
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pt-5 pb-28 sm:px-6 sm:pt-8 sm:pb-16">
      <header className="mb-8 flex items-center justify-between gap-3">
        <h1 className="text-base font-semibold tracking-tight">Атомные привычки</h1>
        <div className="flex items-center gap-2">
          <nav
            aria-label="Разделы"
            className="fixed inset-x-0 bottom-0 z-10 flex border-t border-zinc-800 bg-zinc-950/90 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur sm:static sm:gap-1 sm:rounded-xl sm:border sm:bg-zinc-900 sm:p-1"
          >
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                aria-current={tab === id ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:flex-row sm:gap-2 sm:text-sm ${
                  tab === id ? 'text-emerald-400 sm:bg-zinc-800 sm:text-zinc-50' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="size-5 sm:size-4" aria-hidden />
                {label}
              </button>
            ))}
          </nav>
          <button
            onClick={() => setEditing('new')}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 active:scale-95"
          >
            <Plus className="size-4" strokeWidth={2.5} aria-hidden />
            Привычка
          </button>
        </div>
      </header>

      {saveFailed && (
        <p role="alert" className="mb-6 flex items-center gap-2 rounded-xl bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          Браузер не даёт сохранить данные. Отметки пропадут, когда вы закроете вкладку.
        </p>
      )}

      <main key={tab} className="animate-rise">
        {tab === 'today' ? (
          <Today habits={habits} today={today} onMark={mark} onEdit={setEditing} onAdd={() => setEditing('new')} />
        ) : (
          <Stats habits={habits} today={today} />
        )}
      </main>

      {editing && (
        <HabitModal
          habit={editing === 'new' ? null : editing}
          onSubmit={submit}
          onDelete={remove}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
