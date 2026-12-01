import { useEffect, useRef, useState } from 'react'
import type { Cardbot } from '../data/roster'
import type { MediaEntry } from '../media'
import HoloFrame from './HoloFrame'
import { cn } from '../utils/cn'

interface Props {
  bot: Cardbot
  media: MediaEntry
  hp: number
  maxHp: number
  hitSignal: number      // увеличивается при каждом попадании
  objectiveLabel: string
}

/** Живой босс над полем: GIF-портрет, HP-бар, тряска и вспышка при попаданиях. */
export default function BossPanel({ bot, media, hp, maxHp, hitSignal, objectiveLabel }: Props) {
  const [hit, setHit] = useState(false)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setHit(true)
    const t = setTimeout(() => setHit(false), 440)
    return () => clearTimeout(t)
  }, [hitSignal])

  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100))
  const danger = pct < 30

  return (
    <div className="relative flex flex-col items-center gap-1.5 select-none">
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-black uppercase tracking-widest text-red-300 bg-red-950/70 border border-red-400/50 rounded-full px-2 py-0.5">Дикий босс</span>
        <span className="font-display text-sm sm:text-base text-white text-stroke-dark">{bot.name}</span>
      </div>

      <div
        id="boss-anchor"
        className={cn('relative w-[100px] h-[100px] sm:w-[150px] sm:h-[150px] transition-transform', hit && 'boss-hit')}
      >
        {/* статичный геройский портрет: босс не танцует во время боя */}
        <HoloFrame media={media} mode="art" className="w-full h-full" fancy={false}>
          <div className="holo-sheen" />
          {hit && <div className="absolute inset-0 z-10 bg-white/70 mix-blend-screen rounded-[1.1rem]" />}
        </HoloFrame>
        {danger && <div className="absolute -inset-2 rounded-full border-2 border-red-400/70 animate-pulse" />}
      </div>

      {/* HP / щит босса */}
      <div className="w-[168px] sm:w-[240px]">
        <div className="flex justify-between text-[10px] font-black text-cyan-100 mb-0.5 px-0.5">
          <span>🛡️ ЩИТ</span>
          <span className="tabular-nums">{Math.max(0, Math.ceil(hp))} / {maxHp}</span>
        </div>
        <div className="h-4 rounded-full bg-black/60 border-2 border-white/40 overflow-hidden shadow-[0_0_14px_rgba(255,60,60,.45)]">
          <div
            className={cn('hp-bar-fill h-full rounded-full', danger ? 'bg-gradient-to-r from-red-600 via-red-400 to-orange-300' : 'bg-gradient-to-r from-rose-600 via-fuchsia-500 to-cyan-300')}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="text-center text-[10px] text-cyan-200/90 mt-0.5 font-bold">{objectiveLabel}</div>
      </div>
    </div>
  )
}
