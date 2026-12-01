import { useMemo } from 'react'

/** Яркий кибер-стадион вместо чёрного фона: кольца, частицы, неоновый пол. */
export default function ArenaBackdrop() {
  const sparks = useMemo(
    () => Array.from({ length: 22 }, (_, i) => ({
      left: `${(i * 37 + 13) % 100}%`,
      width: `${3 + (i % 4)}px`,
      height: `${3 + (i % 4)}px`,
      animationDuration: `${6 + (i % 7) * 1.7}s`,
      animationDelay: `${-(i * 0.9)}s`,
      opacity: 0.7,
    })),
    [],
  )
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden arena-bg" aria-hidden>
      {/* неоновый пол-перспектива */}
      <div className="absolute inset-x-0 bottom-0 h-[46%] arena-grid-floor" />
      {/* энергетические кольца стадиона */}
      <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[130vmin] h-[130vmin] rounded-full arena-ring opacity-40" />
      <div className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 w-[92vmin] h-[92vmin] rounded-full arena-ring opacity-50" style={{ animationDelay: '-1.2s' }} />
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 w-[58vmin] h-[58vmin] rounded-full arena-ring opacity-60" style={{ animationDelay: '-0.5s' }} />
      {/* трибуны-огни */}
      <div className="absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(255,210,61,.25),transparent_70%)]" />
      {/* парящие светлячки */}
      {sparks.map((s, i) => (
        <span key={i} className="spark" style={s} />
      ))}
      {/* виньетка */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_45%,transparent_55%,rgba(4,0,20,.72)_100%)]" />
    </div>
  )
}
