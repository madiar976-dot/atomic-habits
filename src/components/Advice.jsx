import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Sparkles } from 'lucide-react'
import { loadPart } from '../lib/update.js'

const AGREED_KEY = 'atomic-habits:advice-agreed'
const ERRORS = {
  limit: 'На сегодня подсказки закончились. Завтра будут новые.',
  busy: 'Бесплатный Gemini сейчас занят. Попробуйте через несколько минут.',
}

/**
 * Кнопка подсказки ИИ. run(ai) спрашивает ИИ и возвращает текст для показа.
 * state: null | 'ask' | 'loading' | { text } | { error }
 */
export function AdviceButton({ run, again, className = '' }) {
  const [state, setState] = useState(null)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const load = async () => {
    setState('loading')
    try {
      const ai = await loadPart(() => import('../lib/advice.js'))
      const text = await run(ai, () => alive.current)
      setState({ text })
    } catch (e) {
      setState({ error: ERRORS[e?.message] ?? 'Не получилось получить подсказку. Проверьте интернет и попробуйте снова.' })
    }
  }
  const start = () => (localStorage.getItem(AGREED_KEY) ? load() : setState('ask'))
  const agree = () => {
    localStorage.setItem(AGREED_KEY, '1')
    load()
  }

  return (
    <div className={className} aria-live="polite">
      {state?.text && (
        <>
          <p className="text-sm break-words whitespace-pre-line text-zinc-200">{state.text}</p>
          <p className="mt-1.5 text-xs text-zinc-400">Ответ ИИ Gemini, он может ошибаться.</p>
        </>
      )}
      {state?.error && <p className="text-sm text-amber-300">{state.error}</p>}
      {state === 'ask' ? (
        <div className="text-sm text-zinc-300">
          <p>
            Название, настройки и отметки привычки, для которой вы нажмёте «Подсказка», уйдут в Google Gemini. В бесплатной версии Google может использовать
            их для улучшения своих продуктов, и их могут читать сотрудники. Имя и почту приложение не добавляет.
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={agree} className="h-10 rounded-lg bg-emerald-500 px-4 font-semibold text-emerald-950 transition hover:bg-emerald-400 active:scale-95">
              Согласен
            </button>
            <button type="button" onClick={() => setState(null)} className="h-10 rounded-lg bg-zinc-800 px-4 font-medium transition hover:bg-zinc-700 active:scale-95">
              Не нужно
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={start}
          disabled={state === 'loading'}
          className="-mb-1 flex h-10 items-center gap-2 text-sm text-zinc-400 transition hover:text-emerald-300"
        >
          {state === 'loading' ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Sparkles className="size-4" aria-hidden />
          )}
          {state === 'loading' ? 'Думаю…' : state?.text ? again : 'Подсказка'}
        </button>
      )}
    </div>
  )
}

/** Совет к готовой привычке */
export default function Advice({ habit, today }) {
  return (
    <AdviceButton
      className="mt-3 border-t border-zinc-800 pt-3"
      again="Другая подсказка"
      run={(ai) => ai.getAdvice(habit, today)}
    />
  )
}
