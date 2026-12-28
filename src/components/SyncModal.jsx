import { useEffect, useRef, useState } from 'react'
import { Bell, Cloud, LoaderCircle, X } from 'lucide-react'
import { loadPart } from '../lib/update.js'

const primary =
  'flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 font-semibold text-emerald-950 transition hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-60'
const secondary =
  'h-11 rounded-xl bg-zinc-800 px-4 text-sm font-medium transition hover:bg-zinc-700 active:scale-95 disabled:opacity-60'

function Reminder({ uid }) {
  const [push, setPush] = useState(null) // модуль push.js
  const [support, setSupport] = useState('checking')
  const [saved, setSaved] = useState(null)
  const [time, setTime] = useState('20:00')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    loadPart(() => import('../lib/push.js'))
      .then(async (module) => {
        const result = await module.pushSupport()
        const current = result === 'ok' ? await module.getReminder(uid).catch(() => null) : null
        if (cancelled) return
        setPush(module)
        setSaved(current)
        if (current) setTime(current)
        setSupport(result)
      })
      .catch(() => !cancelled && setSupport('failed'))
    return () => {
      cancelled = true
    }
  }, [uid])

  const run = async (action, next) => {
    setBusy(true)
    setError('')
    try {
      await action()
      setSaved(next)
    } catch (e) {
      console.error(e)
      setError(
        e.message === 'denied'
          ? 'Уведомления запрещены. Разрешите их для этого сайта в настройках браузера и попробуйте снова.'
          : `Не получилось сохранить напоминание (${e.code ?? e.name}). Проверьте интернет и попробуйте снова.`,
      )
    }
    setBusy(false)
  }

  return (
    <section className="mt-6 border-t border-zinc-800 pt-5">
      <h3 className="flex items-center gap-2 font-semibold">
        <Bell className="size-4 text-zinc-400" aria-hidden />
        Напоминание на этом устройстве
      </h3>
      {support === 'checking' && <p className="mt-2 text-sm text-zinc-400">Проверяем уведомления…</p>}
      {support === 'failed' && <p className="mt-2 text-sm text-amber-300">Нет связи. Откройте это окно позже.</p>}
      {support === 'unsupported' && (
        <p className="mt-2 text-sm text-zinc-400">Этот браузер не умеет показывать уведомления. Попробуйте Chrome.</p>
      )}
      {support === 'install' && (
        <p className="mt-2 text-sm text-zinc-400">
          На iPhone сначала нажмите «Поделиться», затем «На экран „Домой“». Откройте приложение с нового значка и включите
          напоминание там.
        </p>
      )}
      {support === 'ok' && (
        <>
          <p className="mt-1 text-sm text-zinc-400">
            {saved
              ? `Включено на ${saved}. Придёт, только если остались неотмеченные привычки.`
              : 'Придёт раз в день, если остались неотмеченные привычки, а в воскресенье подведёт итог недели.'}
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="time"
              aria-label="Время напоминания"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="h-11 min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-base"
            />
            {(!saved || saved !== time) && (
              <button
                type="button"
                disabled={busy || !time}
                onClick={() => run(() => push.enableReminder(uid, time), time)}
                className="h-11 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 active:scale-95 disabled:opacity-60"
              >
                {saved ? 'Сохранить' : 'Включить'}
              </button>
            )}
            {saved && (
              <button type="button" disabled={busy} onClick={() => run(() => push.disableReminder(uid), null)} className={secondary}>
                Выключить
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-zinc-400">
            Своё время для привычки задаётся в её настройках. Чтобы оно работало, включите напоминания здесь.
          </p>
          {error && <p role="alert" className="mt-2 text-sm text-amber-300">{error}</p>}
        </>
      )}
    </section>
  )
}

function Erase({ sync, onErase }) {
  const [confirming, setConfirming] = useState(false)
  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="h-10 text-sm text-zinc-400 transition hover:text-amber-300">
        Удалить мои данные
      </button>
    )
  }
  return (
    <div role="alert" className="mt-2 rounded-xl bg-amber-400/10 p-4 text-sm">
      <p className="text-amber-200">
        {sync.uid
          ? 'Удалить все привычки, историю и напоминания из облака и с этого устройства? Вернуть их не получится. Google может попросить войти ещё раз.'
          : 'Удалить все привычки и историю с этого устройства? Вернуть их не получится.'}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={sync.erasing}
          onClick={onErase}
          className="h-10 rounded-lg bg-amber-400 px-4 font-semibold text-amber-950 transition hover:bg-amber-300 active:scale-95 disabled:opacity-60"
        >
          {sync.erasing ? 'Удаляем…' : 'Удалить всё'}
        </button>
        <button type="button" disabled={sync.erasing} onClick={() => setConfirming(false)} className="h-10 rounded-lg bg-zinc-800 px-4 font-medium transition hover:bg-zinc-700 active:scale-95">
          Оставить
        </button>
      </div>
    </div>
  )
}

export default function SyncModal({ sync, hasData, onSignIn, onSignOut, onErase, onClose }) {
  const dialog = useRef(null)

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
  }, [])

  const connected = Boolean(sync.uid)
  const busy = sync.status === 'connecting'

  return (
    <dialog
      ref={dialog}
      aria-labelledby="sync-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="modal fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-900 p-5 text-zinc-100 sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-3xl sm:p-6"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 id="sync-title" className="text-lg font-semibold">Синхронизация и напоминания</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="-mr-2 grid size-10 place-items-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      {connected ? (
        <>
          <p className="text-sm break-words text-zinc-300">Подключён аккаунт {sync.email}</p>
          <p className="mt-1 text-sm text-zinc-400" aria-live="polite">
            {sync.offline
              ? 'Сейчас нет связи. Новые отметки отправятся, когда появится интернет.'
              : sync.pending
                ? 'Отправляем изменения…'
                : 'Всё сохранено в облаке. Войдите с этим же аккаунтом на другом устройстве.'}
          </p>
        </>
      ) : (
        <>
          <p className="mb-5 text-sm text-zinc-300">
            Войдите через Google на телефоне и на компьютере, и привычки станут общими. Текущие отметки сохранятся.
          </p>
          <button type="button" onClick={onSignIn} disabled={busy} className={primary}>
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Cloud className="size-4" aria-hidden />
            )}
            {busy ? 'Подключаем…' : 'Войти через Google'}
          </button>
          <p className="mt-3 text-xs text-zinc-400">После входа можно включить напоминания.</p>
        </>
      )}

      {sync.error && <p role="alert" className="mt-3 text-sm text-amber-300">{sync.error}</p>}

      {connected && (
        <>
          <Reminder uid={sync.uid} />
          <button type="button" onClick={onSignOut} className={`${secondary} mt-6 w-full`}>
            Выйти на этом устройстве
          </button>
        </>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 border-t border-zinc-800 pt-3">
        <a href="./privacy.html" className="flex h-10 items-center text-sm text-zinc-400 transition hover:text-zinc-100">
          Конфиденциальность
        </a>
        {(connected || hasData) && <Erase sync={sync} onErase={onErase} />}
      </div>
    </dialog>
  )
}
