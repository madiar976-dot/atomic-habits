// Вход через Google: уходим на его страницу и возвращаемся с ответом в адресе.
// Всплывающее окно не подходит: iPhone его блокирует или не возвращает результат.
import { googleClientId } from './firebaseConfig.js'

const PENDING_KEY = 'atomic-habits:sign-in'
const MAX_AGE = 15 * 60_000

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

export function buildAuthUrl({ redirectUri, state, nonce }) {
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: googleClientId,
    redirect_uri: redirectUri,
    response_type: 'id_token',
    scope: 'openid email profile',
    prompt: 'select_account',
    hl: 'ru',
    state,
    nonce,
  })}`
}

const nonceOf = (token) => {
  try {
    return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).nonce
  } catch {
    return undefined
  }
}

/** null — это не возврат от Google; иначе { idToken } (и deleteUid, если вход был ради удаления) или { error } */
export function parseReturn(hash, pending, now) {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  if (!params.has('state') || !(params.has('id_token') || params.has('error'))) return null
  // Принимаем только ответ на вход, который начали мы сами
  if (!pending || pending.state !== params.get('state') || now - pending.at > MAX_AGE) return { error: 'redirect/stale' }
  if (params.has('error')) {
    const code = params.get('error')
    return { error: code === 'access_denied' ? 'redirect/cancelled' : `redirect/${code}` }
  }
  const idToken = params.get('id_token')
  if (nonceOf(idToken) !== pending.nonce) return { error: 'redirect/stale' }
  return pending.deleteUid ? { idToken, deleteUid: pending.deleteUid } : { idToken }
}

/** deleteUid — подтверждаем личность перед удалением этого аккаунта */
export function startRedirect(deleteUid) {
  const pending = { deleteUid, state: crypto.randomUUID(), nonce: crypto.randomUUID(), at: Date.now() }
  localStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  location.assign(buildAuthUrl({ redirectUri: new URL('./', location.href).href.split(/[?#]/)[0], ...pending }))
}

function takeReturn() {
  let pending = null
  try {
    pending = JSON.parse(localStorage.getItem(PENDING_KEY))
  } catch {
    // без записи о начатом входе ответ не примем
  }
  const result = parseReturn(location.hash, pending, Date.now())
  if (result) {
    localStorage.removeItem(PENDING_KEY)
    // Убираем ответ из адреса, чтобы он не остался в истории
    history.replaceState(null, '', location.pathname + location.search)
  }
  return result
}

/** Ответ Google, если страница открыта возвратом после входа */
export const signInReturn = typeof window === 'undefined' ? null : takeReturn()
