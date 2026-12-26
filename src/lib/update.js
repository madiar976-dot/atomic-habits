// После публикации файлы прошлой версии исчезают с сайта, а телефон может ещё держать
// старую страницу. Тогда часть приложения не загружается, и нужно открыть свежую версию.
const REOPEN_KEY = 'atomic-habits:reopen'

/** Свежая страница ссылается на другой главный файл — значит, открыта старая версия */
export const isOutdated = (freshHtml, scriptUrl) => {
  const file = scriptUrl?.match(/assets\/index-[\w-]+\.js/)?.[0]
  return Boolean(file) && freshHtml.includes('assets/index-') && !freshHtml.includes(file)
}

/** Загружает часть приложения; если она устарела — перезапускает его в свежей версии */
export async function loadPart(load) {
  try {
    return await load()
  } catch (error) {
    const response = await fetch(`./?fresh=${Date.now()}`, { cache: 'no-store' }).catch(() => null)
    if (!response?.ok) throw Object.assign(new Error('offline'), { code: 'offline', cause: error })
    const script = document.querySelector('script[type=module][src]')?.src
    // Не чаще раза в минуту, чтобы не перезапускаться по кругу
    if (isOutdated(await response.text(), script) && Date.now() - Number(sessionStorage.getItem(REOPEN_KEY)) > 60_000) {
      sessionStorage.setItem(REOPEN_KEY, Date.now())
      location.replace(`./?v=${Date.now()}`)
      return new Promise(() => {}) // страница сейчас перезагрузится
    }
    throw error
  }
}

/** true — приложение только что перезапустилось из окна синхронизации */
export const justUpdated = typeof window !== 'undefined'
  && new URLSearchParams(location.search).has('v')
  && Date.now() - Number(sessionStorage.getItem(REOPEN_KEY)) < 15_000

export const explainLoad = (e) => e?.code === 'offline'
  ? 'Нет связи. Проверьте интернет и откройте это окно снова.'
  : `Не удалось загрузить вход (${String(e?.message ?? e).slice(0, 120)}). Закройте приложение полностью и откройте снова.`
