import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Check, Dumbbell, Moon, Plus, Timer, Wind } from 'lucide-react'

const IDEAS = [
  { Icon: BookOpen, name: 'Читать 20 минут', identity: 'читает каждый день', trigger: 'налью утренний кофе', mini: 'Прочитать одну страницу' },
  { Icon: Dumbbell, name: 'Тренировка 30 минут', identity: 'заботится о своём теле', trigger: 'приду домой с работы', mini: 'Сделать 5 приседаний', days: '024' },
  { Icon: Moon, name: 'Лечь спать до 23:00', identity: 'высыпается', trigger: 'почищу зубы вечером', mini: 'Убрать телефон от кровати' },
  { Icon: Wind, name: 'Медитация 10 минут', identity: 'сохраняет спокойствие', trigger: 'проснусь', mini: 'Сделать три глубоких вдоха' },
]

const primary =
  'flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 font-semibold text-emerald-950 transition hover:bg-emerald-400 active:scale-[0.98]'
const quiet = 'h-11 w-full rounded-xl text-sm text-zinc-400 transition hover:text-zinc-100'

export default function Onboarding({ onPick, onExamples, onSignIn }) {
  const [step, setStep] = useState(0)
  const heading = useRef(null)
  useEffect(() => heading.current.focus({ preventScroll: true }), [step])

  const title = (text) => (
    <h2 ref={heading} tabIndex={-1} className="text-2xl font-semibold tracking-tight text-balance outline-none">
      {text}
    </h2>
  )

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <p className="text-sm text-zinc-400">Шаг {step + 1} из 3</p>

      <div key={step} className="flex flex-1 animate-rise flex-col justify-center py-8">
        {step === 0 && (
          <>
            {title('Станьте тем, кем хотите быть')}
            <p className="mt-3 text-zinc-300">
              Каждый раз, когда вы выполняете привычку, вы отдаёте голос за нового себя. Прочитали страницу — голос за
              человека, который читает.
            </p>
            <div className="mt-8 flex justify-between rounded-2xl border border-zinc-800 bg-zinc-900 p-4" aria-hidden>
              {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d, i) => (
                <span key={d} className="flex flex-col items-center gap-1.5 text-xs text-zinc-400">
                  {d}
                  <span className={`grid size-8 place-items-center rounded-lg ${i < 5 ? 'bg-emerald-500 text-emerald-950' : 'bg-zinc-800'}`}>
                    {i < 5 && <Check className="size-4" strokeWidth={3} />}
                  </span>
                </span>
              ))}
            </div>
          </>
        )}
        {step === 1 && (
          <>
            {title('Два правила, чтобы не бросить')}
            <div className="mt-6 space-y-5">
              <div className="flex gap-3">
                <Timer className="mt-0.5 size-5 shrink-0 text-emerald-400" aria-hidden />
                <p className="text-zinc-300">
                  <span className="font-semibold text-zinc-100">Хватит двух минут.</span> Нет сил? Сделайте маленькую
                  версию, она тоже засчитывает день.
                </p>
              </div>
              <div className="flex gap-3">
                <Check className="mt-0.5 size-5 shrink-0 text-emerald-400" aria-hidden />
                <p className="text-zinc-300">
                  <span className="font-semibold text-zinc-100">Не пропускайте дважды.</span> Один пропуск ничего не
                  решает. На следующий день приложение подскажет вернуться.
                </p>
              </div>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            {title('С какой привычки начнём?')}
            <p className="mt-2 text-sm text-zinc-400">Выберите одну. Всё можно изменить перед сохранением.</p>
            <ul className="mt-5 space-y-2">
              {IDEAS.map(({ Icon, ...idea }) => (
                <li key={idea.name}>
                  <button
                    onClick={() => onPick(idea)}
                    className="flex w-full items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-3.5 text-left transition hover:border-emerald-500/50 active:scale-[0.98]"
                  >
                    <Icon className="size-5 shrink-0 text-emerald-400" aria-hidden />
                    <span>
                      <span className="block font-medium">{idea.name}</span>
                      <span className="block text-sm text-zinc-400">Я — человек, который {idea.identity}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {step < 2 ? (
        <button onClick={() => setStep(step + 1)} className={primary}>
          Дальше
          <ArrowRight className="size-4" aria-hidden />
        </button>
      ) : (
        <button onClick={() => onPick({})} className={primary}>
          <Plus className="size-4" aria-hidden />
          Создать свою
        </button>
      )}
      {step === 0 && <button onClick={onSignIn} className={quiet}>Уже пользуюсь, войти</button>}
      {step === 1 && <button onClick={() => setStep(0)} className={quiet}>Назад</button>}
      {step === 2 && <button onClick={onExamples} className={quiet}>Сначала посмотреть на примерах</button>}
    </div>
  )
}
