import { useCallback, useEffect, useRef, useState } from 'react'
import { loadHabits, saveHabits, subscribeHabits } from './habits.js'
import { applyOp } from './ops.js'
import { loadPart } from './update.js'
import { signInReturn, startRedirect } from './redirect.js'

// Какой аккаунт подключён на этом устройстве. Нет записи — Firebase вообще не загружается.
const UID_KEY = 'atomic-habits:uid'
const readUid = () => {
  try {
    return localStorage.getItem(UID_KEY)
  } catch {
    return null
  }
}

export const loadCloud = () => loadPart(() => import('./cloud.js'))

const ERRORS = {
  'redirect/cancelled': 'Вход отменён. Попробуйте снова, когда будете готовы.',
  'auth/network-request-failed': 'Нет связи с Google. Проверьте интернет и попробуйте снова.',
  'delete/other-account': 'Вы вошли в другой аккаунт, поэтому ничего не удалено. Войдите в нужный и попробуйте снова.',
  'redirect/stale': 'Вход не завершён. Нажмите «Войти через Google» ещё раз.',
  offline: 'Нет связи. Проверьте интернет и попробуйте снова.',
  unavailable: 'Нет связи с облаком. Проверьте интернет и попробуйте снова.',
}
const explain = (e) => ERRORS[e?.code] ?? `Не получилось включить синхронизацию (${e?.code ?? String(e?.message ?? e).slice(0, 120)}).`

/** Привычки + синхронизация. sync.status: 'off' | 'connecting' | 'on' | 'error' */
export function useHabits() {
  const [habits, setHabits] = useState(loadHabits)
  const [saveFailed, setSaveFailed] = useState(false)
  const [sync, setSync] = useState(() => ({ status: readUid() ? 'connecting' : 'off' }))
  const conn = useRef({ uid: null, queue: readUid() ? [] : null, cloud: null, stop: null })
  const latest = useRef(habits)
  latest.current = habits

  useEffect(() => setSaveFailed(!saveHabits(habits)), [habits])
  useEffect(() => subscribeHabits(setHabits), [])

  const fail = useCallback((e) => {
    console.error(e)
    setSync((s) => ({ ...s, status: 'error', error: 'Облако не приняло изменение. Обновите страницу и проверьте отметки.' }))
  }, [])

  const connect = useCallback((cloud, user) => {
    const c = conn.current
    c.stop?.()
    c.cloud = cloud
    c.uid = user.uid
    // Отметки, сделанные, пока приложение подключалось
    c.queue?.forEach((op) => cloud.write(user.uid, op).catch(fail))
    c.queue = null
    setSync({ status: 'on', email: user.email, uid: user.uid })
    cloud.canAdvise(user.uid).then((canAdvise) => setSync((s) => (s.uid === user.uid ? { ...s, canAdvise } : s)))
    c.stop = cloud.watch(
      user.uid,
      (next, meta) => {
        setHabits(next)
        setSync((s) => ({ ...s, ...meta, status: 'on', error: undefined }))
      },
      fail,
    )
  }, [fail])

  // Возобновляем подключение при открытии приложения
  useEffect(() => {
    let cancelled = false
    if (readUid()) {
      loadCloud()
        .then(async (cloud) => {
          const user = await cloud.currentUser()
          if (cancelled) return
          if (user) return connect(cloud, user)
          localStorage.removeItem(UID_KEY)
          conn.current.queue = null
          setSync({ status: 'off', error: 'Вход в Google устарел. Войдите снова, чтобы продолжить синхронизацию.' })
        })
        .catch(() => {
          if (!cancelled) setSync({ status: 'error', error: 'Нет связи с облаком. Отметки сохраняются на этом устройстве.' })
        })
    }
    // Вход или выход в другой вкладке
    const onStorage = (e) => e.key === UID_KEY && location.reload()
    window.addEventListener('storage', onStorage)
    return () => {
      cancelled = true
      conn.current.stop?.()
      window.removeEventListener('storage', onStorage)
    }
  }, [connect])

  const dispatch = useCallback((op) => {
    setHabits((list) => applyOp(list, op))
    const c = conn.current
    if (c.uid) c.cloud.write(c.uid, op).catch(fail)
    else c.queue?.push(op)
  }, [fail])

  const complete = useCallback(async (getUser) => {
    setSync({ status: 'connecting' })
    let cloud
    try {
      cloud = await loadCloud()
      const user = await getUser(cloud)
      conn.current.queue = []
      await cloud.firstSync(user.uid, latest.current)
      localStorage.setItem(UID_KEY, user.uid)
      connect(cloud, user)
    } catch (e) {
      console.error(e)
      conn.current.queue = null
      await cloud?.leave().catch(() => {})
      setSync({ status: 'off', error: explain(e) })
    }
  }, [connect])

  const signIn = useCallback(() => {
    setSync({ status: 'connecting' })
    startRedirect()
  }, [])

  // Удаляет всё и открывает приложение с чистого листа
  const erase = useCallback(async (uid, idToken) => {
    setSync((s) => ({ ...s, erasing: true, error: undefined }))
    try {
      if (uid) {
        const cloud = await loadCloud()
        if (idToken) await cloud.signInWithToken(idToken)
        else if (!(await cloud.currentUser()) || !cloud.isFreshSignIn()) return startRedirect(uid)
        conn.current.stop?.()
        await cloud.deleteEverything(uid)
      }
      Object.keys(localStorage).filter((k) => k.startsWith('atomic-habits:')).forEach((k) => localStorage.removeItem(k))
      location.replace('./')
    } catch (e) {
      console.error(e)
      const code = e?.code ?? String(e?.message ?? e).slice(0, 120)
      setSync((s) => ({ ...s, erasing: false, error: ERRORS[code] ?? `Удалить не получилось (${code}). Попробуйте ещё раз.` }))
    }
  }, [])

  // Возврат со страницы входа Google
  const returned = useRef(signInReturn)
  useEffect(() => {
    const result = returned.current
    returned.current = null
    if (result?.deleteUid) erase(result.deleteUid, result.idToken)
    else if (result?.idToken) complete((cloud) => cloud.signInWithToken(result.idToken))
    else if (result) setSync({ status: 'off', error: explain({ code: result.error }) })
    // Вернулись кнопкой «Назад», не войдя
    const onShow = (e) => e.persisted && !conn.current.uid && location.reload()
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [complete, erase])

  const signOut = useCallback(async () => {
    const c = conn.current
    c.stop?.()
    const { cloud } = c
    conn.current = { uid: null, queue: null, cloud: null, stop: null }
    localStorage.removeItem(UID_KEY)
    setSync({ status: 'off' })
    await cloud?.leave().catch(() => {})
  }, [])

  return { habits, dispatch, saveFailed, sync, signIn, signOut, erase }
}
