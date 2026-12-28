// Подгружается отдельно и только тем, кто включил синхронизацию.
import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, deleteUser, getAuth, onAuthStateChanged, signInWithCredential, signOut } from 'firebase/auth'
import {
  FieldPath, clearIndexedDbPersistence, collection, deleteDoc, deleteField, doc, getDoc, getDocsFromServer,
  initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, setDoc, terminate,
  updateDoc, writeBatch,
} from 'firebase/firestore'
import { firebaseConfig } from './firebaseConfig.js'
import { planFirstSync } from './merge.js'

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
auth.languageCode = 'ru'
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})

const habitsOf = (uid) => collection(db, 'users', uid, 'habits')
const habitDoc = (uid, id) => doc(db, 'users', uid, 'habits', id)

const toDoc = (h, order) => ({
  name: h.name,
  identity: h.identity,
  trigger: h.trigger ?? '',
  mini: h.mini ?? '',
  days: h.days ?? '',
  remindAt: h.remindAt ?? '',
  perWeek: h.perWeek ?? 0,
  kind: h.kind ?? '',
  part: h.part ?? '',
  off: h.off ?? '',
  createdAt: h.createdAt,
  isExample: Boolean(h.isExample),
  order,
  log: h.log,
})
const fromDoc = (uid) => (d) => ({ ...d.data(), id: d.id, log: d.data().log ?? {}, syncedBy: uid })

export const currentUser = () => new Promise((resolve) => {
  const stop = onAuthStateChanged(auth, (user) => {
    stop()
    resolve(user)
  })
})

// Завершает вход, начатый в redirect.js
export async function signInWithToken(idToken) {
  const { user } = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken))
  return user
}

// Подсказки ИИ открыты только тем, кого владелец добавил в testers
export const canAdvise = (uid) => getDoc(doc(db, 'testers', uid)).then((d) => d.exists(), () => false)

export const leave = () => signOut(auth)

// Google разрешает удалить аккаунт только вскоре после входа
export const isFreshSignIn = () => Date.now() - Date.parse(auth.currentUser?.metadata.lastSignInTime) < 4 * 60_000

/** Удаляет из облака привычки, подписки на напоминания и сам аккаунт приложения */
export async function deleteEverything(uid) {
  if (auth.currentUser?.uid !== uid) throw Object.assign(new Error('other account'), { code: 'delete/other-account' })
  for (const name of ['devices', 'habits']) {
    const { docs } = await getDocsFromServer(collection(db, 'users', uid, name))
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db)
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref))
      await batch.commit()
    }
  }
  await deleteUser(auth.currentUser)
  // Копия на этом устройстве; если открыта вторая вкладка, браузер не даст её стереть
  await terminate(db).then(() => clearIndexedDbPersistence(db)).catch(() => {})
}

// Объединяет привычки устройства с облаком. Нужна сеть.
export async function firstSync(uid, local) {
  const snap = await getDocsFromServer(habitsOf(uid))
  const plan = planFirstSync(local, snap.docs.map(fromDoc(uid)), uid)
  const batch = writeBatch(db)
  const base = Date.now()
  plan.create.forEach((h, i) => batch.set(habitDoc(uid, h.id), toDoc(h, base + i)))
  for (const { id, log } of plan.marks) {
    batch.update(habitDoc(uid, id), ...Object.entries(log).flatMap(([day, v]) => [new FieldPath('log', day), v]))
  }
  if (plan.create.length || plan.marks.length) await batch.commit()
}

export function write(uid, op) {
  const ref = habitDoc(uid, op.id ?? op.habit.id)
  switch (op.type) {
    case 'create':
      return setDoc(ref, toDoc(op.habit, Date.now()))
    case 'remove':
      return deleteDoc(ref)
    case 'edit':
      return updateDoc(ref, op.fields)
    case 'mark':
      return updateDoc(ref, new FieldPath('log', op.day), op.value ?? deleteField())
  }
}

// onChange(habits, { offline, pending })
export function watch(uid, onChange, onError) {
  return onSnapshot(
    habitsOf(uid),
    { includeMetadataChanges: true },
    (snap) => {
      // Пустой кэш без сети — это «ещё не знаем», а не «привычек нет»
      if (snap.metadata.fromCache && snap.empty) return
      const habits = snap.docs.map(fromDoc(uid)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      onChange(habits, { offline: snap.metadata.fromCache, pending: snap.metadata.hasPendingWrites })
    },
    onError,
  )
}
