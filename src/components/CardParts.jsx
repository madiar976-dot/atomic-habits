import { PartyPopper, Pencil, TriangleAlert } from 'lucide-react'

// Общие части карточек полезной и вредной привычки

export function RiskBadge({ children }) {
  return (
    <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-300">
      <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
      {children}
    </p>
  )
}

export function MilestoneBadge({ days, identity }) {
  return (
    <p className="mb-3 flex animate-rise items-start gap-2 rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-sm text-emerald-200">
      <PartyPopper className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span className="min-w-0 break-words">
        <span className="font-semibold">{days} дней!</span> Вы уже человек, который {identity}.
      </span>
    </p>
  )
}

export function CardTitle({ habit }) {
  return (
    <div className="min-w-0 flex-1">
      <h4 className="font-semibold break-words">
        {habit.name}
        {habit.isExample && (
          <span className="ml-2 rounded-md bg-zinc-800 px-1.5 py-0.5 align-middle text-xs font-normal text-zinc-400">
            пример
          </span>
        )}
      </h4>
      <p className="mt-0.5 text-sm break-words text-zinc-400">Я — человек, который {habit.identity}</p>
    </div>
  )
}

export function EditButton({ habit, onEdit }) {
  return (
    <button
      onClick={onEdit}
      aria-label={`Изменить «${habit.name}»`}
      title="Изменить"
      className="-mt-1 -mr-1 grid size-10 shrink-0 place-items-center rounded-lg text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
    >
      <Pencil className="size-4" aria-hidden />
    </button>
  )
}

export function Details({ rows, className = '' }) {
  const shown = rows.filter(([, text]) => text)
  if (!shown.length) return null
  return (
    <ul className={`mt-3 space-y-1.5 text-sm text-zinc-300 ${className}`}>
      {shown.map(([Icon, text]) => (
        <li key={text} className="flex gap-2">
          <Icon className="mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden />
          <span className="min-w-0 break-words">{text}</span>
        </li>
      ))}
    </ul>
  )
}
