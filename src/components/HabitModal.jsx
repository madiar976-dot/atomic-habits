import { useEffect, useRef, useState } from 'react'
import { Archive, Trash2, X } from 'lucide-react'
import { AdviceButton } from './Advice.jsx'
import { cleanIdentity, cleanTrigger } from '../lib/habits.js'
import { countVotes } from '../lib/schedule.js'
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
const KINDS = [['', 'Полезная'], ['quit', 'Хочу бросить']]
const PARTS = [['morning', 'Утро'], ['day', 'День'], ['evening', 'Вечер'], ['', 'Любое']]
const PLANS = [[false, 'По дням недели'], [true, 'Несколько раз']]
const TIMES = [1, 2, 3, 4, 5, 6].map((n) => [n, n])

function Choice({ label, hint, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-1.5 flex gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
        {options.map(([id, text]) => (
          <button
            key={text}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={`h-9 flex-1 rounded-lg px-1 text-sm font-medium transition active:scale-95 ${
              value === id ? 'bg-zinc-700 text-zinc-50' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {text}
          </button>
        ))}
      </div>
      {hint && <p className="mt-1.5 text-xs text-zinc-400">{hint}</p>}
    </fieldset>
  )
}

function DaysField({ value, onChange }) {
  const toggle = (d) =>
    onChange([...EVERY_DAY].filter((x) => (x === d ? !value.includes(x) : value.includes(x))).join(''))
  return (
    <fieldset>
      <legend className="sr-only">По каким дням</legend>
      <div className="flex gap-1.5">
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
export default function HabitModal({ habit, today, canAdvise, onSubmit, onArchive, onDelete, onClose }) {
  const isNew = !habit?.id
  const [days, setDays] = useState(habit?.days || EVERY_DAY)
  const [kind, setKind] = useState(habit?.kind ?? '')
  const [part, setPart] = useState(habit?.part ?? '')
  const [several, setSeveral] = useState(Boolean(habit?.perWeek))
  const [perWeek, setPerWeek] = useState(habit?.perWeek || 3)
  const quit = kind === 'quit'
  const [remindAt, setRemindAt] = useState(habit?.remindAt ?? '')
  const dialog = useRef(null)
  const form = useRef(null)
  const [named, setNamed] = useState(Boolean(habit?.name))
  const shown = useRef([]) // варианты, которые уже предложил ИИ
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

  // Заполняет пустые поля и свои прошлые варианты; то, что человек вписал сам, не трогает
  const suggest = async (ai, isAlive) => {
    const inputs = ['identity', 'trigger', 'mini'].map((key) => [key, form.current.elements.namedItem(key)])
    const isOwn = (key, value) => value.trim() && !shown.current.some((s) => s[key] === value)
    const filled = Object.fromEntries(inputs.map(([key, el]) => [key, el.value]).filter(([key, value]) => isOwn(key, value)))
    const name = form.current.elements.namedItem('name').value.trim()
    const draft = await ai.getDraft({ name, kind, filled, shown: shown.current }, today)
    if (!isAlive()) return ''
    let changed = false
    for (const [key, el] of inputs) {
      if (!draft[key] || isOwn(key, el.value)) continue
      el.value = draft[key]
      changed = true
    }
    shown.current = [...shown.current, draft].slice(-5)
    return changed ? 'Заполнил поля ниже. Проверьте и поправьте под себя.' : 'Все поля вы уже заполнили сами, я ничего не менял.'
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const fields = {
      name: data.get('name').trim(),
      identity: cleanIdentity(data.get('identity')),
      trigger: quit ? data.get('trigger').trim() : cleanTrigger(data.get('trigger')),
      mini: data.get('mini').trim(),
      days: quit || several || days === EVERY_DAY ? '' : days,
      perWeek: !quit && several ? perWeek : 0,
      part: quit ? '' : part,
      kind,
      remindAt,
    }
    if (quit) {
      const since = data.get('since')
      fields.createdAt = since && since <= today ? since : today
    }
    if (!fields.name || !fields.identity) {
      setError('Заполните название и идентичность.')
      return
    }
    if (!quit && !several && !days) {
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

      <form ref={form} onSubmit={handleSubmit} className="space-y-4">
        {isNew && (
          <Choice
            label="Какая привычка"
            options={KINDS}
            value={kind}
            onChange={setKind}
            hint={quit ? 'Чистые дни считаются сами. Отмечать нужно только срыв.' : ''}
          />
        )}
        <div>
          <Field
            label="Название привычки"
            name="name"
            required
            defaultValue={habit?.name}
            onChange={(e) => setNamed(Boolean(e.target.value.trim()))}
            placeholder={quit ? 'Не курить' : 'Медитация 10 минут'}
          />
          {isNew && canAdvise && named && <AdviceButton key={kind} className="mt-2" again="Другой вариант" run={suggest} />}
        </div>
        <Field
          label="Идентичность"
          prefix="Я — человек, который"
          name="identity"
          required
          defaultValue={habit?.identity}
          placeholder={quit ? 'заботится о своём здоровье' : 'сохраняет спокойствие'}
          hint={quit ? 'Каждый день без срыва — голос за то, кем вы становитесь.' : 'Каждое выполнение — голос за то, кем вы становитесь.'}
        />
        <Field
          label={quit ? 'Что подталкивает' : 'Триггер'}
          prefix={quit ? undefined : 'После того как я'}
          name="trigger"
          defaultValue={habit?.trigger}
          placeholder={quit ? 'Перерыв с коллегами' : 'почищу зубы утром'}
          hint={quit ? 'Когда знаешь причину, проще убрать её с глаз.' : 'Привяжите привычку к тому, что уже делаете каждый день.'}
        />
        <Field
          label={quit ? 'Что сделать вместо' : 'Правило 2 минут'}
          name="mini"
          defaultValue={habit?.mini}
          placeholder={quit ? 'Выпить стакан воды' : 'Сделать три глубоких вдоха'}
          hint={quit ? undefined : 'Упрощённая версия на случай усталости. Тоже засчитывает день.'}
        />

        {quit ? (
          <label className="block">
            <span className="text-sm font-medium">Без срывов с</span>
            <input
              name="since"
              type="date"
              max={today}
              defaultValue={habit?.createdAt ?? today}
              className="mt-1.5 block h-11 w-full min-w-0 appearance-none rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-left text-base"
            />
          </label>
        ) : (
          <>
            <div className="space-y-2">
              <Choice label="Как часто" options={PLANS} value={several} onChange={setSeveral} />
              {several ? (
                <Choice
                  label={<span className="sr-only">Сколько раз в неделю</span>}
                  options={TIMES}
                  value={perWeek}
                  onChange={setPerWeek}
                  hint="Столько раз в неделю, в любые дни."
                />
              ) : (
                <DaysField value={days} onChange={setDays} />
              )}
            </div>
            <Choice label="Время дня" options={PARTS} value={part} onChange={setPart} />
          </>
        )}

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
              Удалить привычку и её историю ({votesLabel(countVotes(habit, today))})? Вернуть их не получится.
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
          <div className="mt-3 border-t border-zinc-800 pt-3">
          <button
            type="button"
            onClick={() => onArchive(habit)}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm text-zinc-300 transition hover:text-zinc-50"
          >
            <Archive className="size-4" aria-hidden />
            Убрать в архив
          </button>
          <p className="text-center text-xs text-zinc-400">Голоса и история сохранятся в «Статистике».</p>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm text-zinc-400 transition hover:text-amber-300"
          >
            <Trash2 className="size-4" aria-hidden />
            Удалить привычку
          </button>
          </div>
        ))}
    </dialog>
  )
}
