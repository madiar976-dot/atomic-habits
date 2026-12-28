import { useEffect, useState } from 'react'
import { BarChart3, CalendarCheck, Cloud, CloudAlert, CloudCheck, Plus, TriangleAlert } from 'lucide-react'
import { toKey } from './lib/dates.js'
import { newId, seedHabits } from './lib/habits.js'
import { offArchived, offRestored } from './lib/schedule.js'
import { useHabits } from './lib/useHabits.js'
import { signInReturn } from './lib/redirect.js'
import { justUpdated } from './lib/update.js'
import Today from './components/Today.jsx'
import Stats from './components/Stats.jsx'
import HabitModal from './components/HabitModal.jsx'
import SyncModal from './components/SyncModal.jsx'
import Onboarding from './components/Onboarding.jsx'

const WELCOME_KEY = 'atomic-habits:welcome'
const wasWelcomed = () => {
  try {
    return localStorage.getItem(WELCOME_KEY) !== null
  } catch {
    return false
  }
}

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
  const { habits, dispatch, saveFailed, sync, signIn, signOut, erase } = useHabits()
  const [tab, setTab] = useState('today')
  const [editing, setEditing] = useState(null) // null | заготовка без id | привычка
  const [syncOpen, setSyncOpen] = useState(Boolean(signInReturn) || justUpdated) // после входа или обновления сразу открываем окно

  const [welcomed, setWelcomed] = useState(wasWelcomed)

  // Знакомство показываем один раз и только тем, у кого ещё ничего нет
  const isStarted = welcomed || habits.length > 0 || Boolean(sync.uid)
  useEffect(() => {
    if (!isStarted) return
    setWelcomed(true)
    try {
      localStorage.setItem(WELCOME_KEY, '1')
    } catch {
      // покажем знакомство ещё раз, это не страшно
    }
  }, [isStarted])

  // type: 'full' | 'mini' | null (снять отметку)
  const mark = (id, type, day = today) => dispatch({ type: 'mark', id, day, value: type })

  const submit = (fields) => {
    dispatch(
      editing.id
        ? { type: 'edit', id: editing.id, fields }
        : { type: 'create', habit: { id: newId(), createdAt: today, log: {}, ...fields } },
    )
    setEditing(null)
    setTab('today')
  }

  const remove = (id) => {
    dispatch({ type: 'remove', id })
    setEditing(null)
  }

  const setOff = (habit, off) => {
    dispatch({ type: 'edit', id: habit.id, fields: { off } })
    setEditing(null)
  }

  const syncTrouble = sync.status === 'error' || (sync.status === 'off' && sync.error)
  const [SyncIcon, syncLabel, syncColor] = syncTrouble
    ? [CloudAlert, 'Синхронизация: нужна проверка', 'text-amber-300']
    : sync.uid
      ? [CloudCheck, 'Синхронизация включена', 'text-emerald-400']
      : [Cloud, 'Синхронизация и напоминания', 'text-zinc-400']

  const modals = (
    <>
      {syncOpen && <SyncModal sync={sync} onSignIn={signIn} onSignOut={signOut} onErase={() => erase(sync.uid)} hasData={habits.length > 0} onClose={() => setSyncOpen(false)} />}
      {editing && <HabitModal habit={editing} today={today} canAdvise={sync.canAdvise} onSubmit={submit} onArchive={(h) => setOff(h, offArchived(h, today))} onDelete={remove} onClose={() => setEditing(null)} />}
    </>
  )

  if (!isStarted) {
    return (
      <>
        <Onboarding
          onPick={setEditing}
          onExamples={() => seedHabits(today).forEach((habit) => dispatch({ type: 'create', habit }))}
          onSignIn={() => setSyncOpen(true)}
        />
        {modals}
      </>
    )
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
            onClick={() => setSyncOpen(true)}
            aria-label={syncLabel}
            title={syncLabel}
            className={`grid size-10 place-items-center rounded-xl transition hover:bg-zinc-800 active:scale-95 ${syncColor}`}
          >
            <SyncIcon className="size-5" aria-hidden />
          </button>
          <button
            onClick={() => setEditing({})}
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
          <Today habits={habits} today={today} onMark={mark} onEdit={setEditing} onAdd={() => setEditing({})} canAdvise={sync.canAdvise} />
        ) : (
          <Stats habits={habits} today={today} onRestore={(h) => setOff(h, offRestored(h, today))} />
        )}
      </main>

      {modals}
    </div>
  )
}
