import { useEffect, useRef, useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { cleanIdentity, cleanTrigger, countVotes } from '../lib/habits.js'
import { WEEKDAYS, votesLabel } from '../lib/dates.js'

function Field({ label, prefix, hint, ...input }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <span className="mt-1.5 block rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 transition focus-within:border-emerald-500">
        {prefix && <span className="block text-sm text-zinc-400">{prefix}</span>}
        <input
          {...input}
          maxLength={120}
          autoComplete="off"
          className="w-full bg-transparent text-base outline-none placeholder:text-zinc-500"
        />
      </span>
      {hint && <span className="mt-1.5 block text-xs text-zinc-400">{hint}</span>}
    </label>
  )
}

const EVERY_DAY = '0123456'

function DaysField({ value, onChange }) {
  const toggle = (d) =>
    onChange([...EVERY_DAY].filter((x) => (x === d ? !value.includes(x) : value.includes(x))).join(''))
  return (
    <fieldset>
      <legend className="text-sm font-medium">По каким дням</legend>
      <div className="mt-1.5 flex gap-1.5">
        {WEEKDAYS.map((name, i) => {
          const on = value.includes(i)
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(String(i))}
              className={`h-11 flex-1 rounded-lg text-sm font-medium transition active:scale-95 ${
                on ? 'bg-emerald-500 text-emerald-950' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}
            >
              {name}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/** habit без id — заготовка для новой привычки */
export default function HabitModal({ habit, onSubmit, onDelete, onClose }) {
  const isNew = !habit?.id
  const [days, setDays] = useState(habit?.days || EVERY_DAY)
  const [remindAt, setRemindAt] = useState(habit?.remindAt ?? '')
  const dialog = useRef(null)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const el = dialog.current
    if (!el.open) el.showModal()
    // showModal() ставит фокус на крестик, поэтому переносим его в первое поле
    if (isNew) el.querySelector('[name=name]').focus()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [isNew])

  const handleSubmit = (e) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const fields = {
      name: data.get('name').trim(),
      identity: cleanIdentity(data.get('identity')),
      trigger: cleanTrigger(data.get('trigger')),
      mini: data.get('mini').trim(),
      days: days === EVERY_DAY ? '' : days,
      remindAt,
    }
    if (!fields.name || !fields.identity) {
      setError('Заполните название и идентичность.')
      return
    }
    if (!days) {
      setError('Выберите хотя бы один день недели.')
      return
    }
    onSubmit(fields)
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="modal fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-900 p-5 text-zinc-100 sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-3xl sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 id="modal-title" className="text-lg font-semibold">
          {isNew ? 'Новая привычка' : 'Изменить привычку'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="-mr-2 grid size-10 place-items-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Название привычки" name="name" required defaultValue={habit?.name} placeholder="Медитация 10 минут" />
        <Field
          label="Идентичность"
          prefix="Я — человек, который"
          name="identity"
          required
          defaultValue={habit?.identity}
          placeholder="сохраняет спокойствие"
          hint="Каждое выполнение — голос за то, кем вы становитесь."
        />
        <Field
          label="Триггер"
          prefix="После того как я"
          name="trigger"
          defaultValue={habit?.trigger}
          placeholder="почищу зубы утром"
          hint="Привяжите привычку к тому, что уже делаете каждый день."
        />
        <Field
          label="Правило 2 минут"
          name="mini"
          defaultValue={habit?.mini}
          placeholder="Сделать три глубоких вдоха"
          hint="Упрощённая версия на случай усталости. Тоже засчитывает день."
        />

        <DaysField value={days} onChange={setDays} />

        <div>
          <label htmlFor="remind-at" className="text-sm font-medium">Напомнить в</label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="remind-at"
              type="time"
              value={remindAt}
              onChange={(e) => setRemindAt(e.target.value)}
              className="h-11 min-w-0 flex-1 appearance-none rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-left text-base"
            />
            {remindAt && (
              <button
                type="button"
                onClick={() => setRemindAt('')}
                className="h-11 rounded-xl bg-zinc-800 px-4 text-sm font-medium transition hover:bg-zinc-700 active:scale-95"
              >
                Убрать
              </button>
            )}
          </div>
          <p className="mt-1.5 text-xs text-zinc-400">
            Необязательно. Придёт на устройства, где включены напоминания (значок облака).
          </p>
        </div>

        {error && <p role="alert" className="text-sm text-amber-300">{error}</p>}

        <button
          type="submit"
          className="h-12 w-full rounded-xl bg-emerald-500 font-semibold text-emerald-950 transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          {isNew ? 'Создать привычку' : 'Сохранить'}
        </button>
      </form>

      {!isNew &&
        (confirming ? (
          <div role="alert" className="mt-4 rounded-xl bg-amber-400/10 p-4 text-sm">
            <p className="text-amber-200">
              Удалить привычку и её историю ({votesLabel(countVotes(habit))})? Вернуть их не получится.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => onDelete(habit.id)}
                className="h-10 rounded-lg bg-amber-400 px-4 font-semibold text-amber-950 transition hover:bg-amber-300 active:scale-95"
              >
                Удалить
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="h-10 rounded-lg bg-zinc-800 px-4 font-medium transition hover:bg-zinc-700 active:scale-95"
              >
                Оставить
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm text-zinc-400 transition hover:text-amber-300"
          >
            <Trash2 className="size-4" aria-hidden />
            Удалить привычку
          </button>
        ))}
    </dialog>
  )
}
