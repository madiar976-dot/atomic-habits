// Напоминания. Подписка устройства хранится в облаке, рассылает их reminders/Code.gs.
import { deleteToken, getMessaging, getToken, isSupported } from 'firebase/messaging'
import { deleteDoc, doc, getDoc, getFirestore, setDoc } from 'firebase/firestore'
import { getApp } from 'firebase/app'
import { toKey } from './dates.js'

const DEVICE_KEY = 'atomic-habits:device'

function deviceId() {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

const deviceDoc = (uid) => doc(getFirestore(getApp()), 'users', uid, 'devices', deviceId())

export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

/** 'ok' | 'install' (iPhone: сначала на экран «Домой») | 'unsupported' */
export async function pushSupport() {
  if (isIos() && !isInstalled()) return 'install'
  return (await isSupported().catch(() => false)) ? 'ok' : 'unsupported'
}

export async function getReminder(uid) {
  const snap = await getDoc(deviceDoc(uid))
  return snap.exists() && Notification.permission === 'granted' ? snap.data().time : null
}

export async function enableReminder(uid, time) {
  // Запрос разрешения — первым делом: iPhone требует, чтобы он шёл сразу за нажатием
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('denied')
  await navigator.serviceWorker.register('./sw.js')
  const registration = await navigator.serviceWorker.ready
  const token = await getToken(getMessaging(getApp()), { serviceWorkerRegistration: registration })
  await setDoc(deviceDoc(uid), {
    token,
    time,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    // Время уже прошло — начинаем с завтрашнего дня
    lastSent: new Date().toTimeString().slice(0, 5) >= time ? toKey(new Date()) : '',
  })
}

export async function disableReminder(uid) {
  await deleteDoc(deviceDoc(uid))
  await deleteToken(getMessaging(getApp())).catch(() => {})
}
