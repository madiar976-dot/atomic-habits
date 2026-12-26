import { useEffect, useRef, useState } from 'react'
import { Bell, Cloud, LoaderCircle, X } from 'lucide-react'
import { loadCloud } from '../lib/useHabits.js'
import { explainLoad, loadPart } from '../lib/update.js'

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
              : 'Придёт раз в день, если остались неотмеченные привычки.'}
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
          {error && <p role="alert" className="mt-2 text-sm text-amber-300">{error}</p>}
        </>
      )}
    </section>
  )
}

export default function SyncModal({ sync, onSignIn, onSignOut, onClose }) {
  const dialog = useRef(null)
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
    // Загружаем вход заранее: иначе Safari посчитает окно Google всплывающей рекламой
    loadCloud().then(() => setReady(true), (e) => setLoadError(explainLoad(e)))
  }, [])

  const connected = Boolean(sync.uid)
  const busy = sync.status === 'connecting'
  const error = loadError || sync.error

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
          <button type="button" onClick={onSignIn} disabled={!ready || busy} className={primary}>
            {busy || (!ready && !loadError) ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Cloud className="size-4" aria-hidden />
            )}
            {busy ? 'Подключаем…' : 'Войти через Google'}
          </button>
          <p className="mt-3 text-xs text-zinc-400">После входа можно включить напоминания.</p>
        </>
      )}

      {error && <p role="alert" className="mt-3 text-sm text-amber-300">{error}</p>}

      {connected && (
        <>
          <Reminder uid={sync.uid} />
          <button type="button" onClick={onSignOut} className={`${secondary} mt-6 w-full`}>
            Выйти на этом устройстве
          </button>
        </>
      )}
    </dialog>
  )
}
