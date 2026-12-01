import type { Cardbot } from '../data/roster'
import type { MediaEntry } from '../media'
import { cn } from '../utils/cn'

export interface BoosterSlot {
  bot: Cardbot
  media: MediaEntry
  charge: number        // 0..100
  power: number         // 1..5
  upgradeCost: number
}

interface Props {
  slots: BoosterSlot[]
  crystals: number
  easyFree: boolean
  onUse: (botId: string) => void
  onUpgrade: (botId: string) => void
}

/** Перки кардботов с настоящими круглыми аватарами + апгрейд за кристаллы. */
export default function BoostersBar({ slots, crystals, easyFree, onUse, onUpgrade }: Props) {
  return (
    <div className="flex items-end justify-center gap-2 sm:gap-4 px-2 pb-1 pt-1">
      {slots.map((s) => {
        const ready = s.charge >= 100 || easyFree
        const canUp = crystals >= s.upgradeCost && s.power < 5
        return (
          <div key={s.bot.id} className="flex flex-col items-center gap-1 w-[92px] sm:w-[116px]">
            <button
              onClick={() => onUse(s.bot.id)}
              disabled={!ready}
              title={`${s.bot.skillName}: ${s.bot.bio}`}
              className={cn(
                'relative w-14 h-14 sm:w-20 sm:h-20 rounded-full overflow-hidden border-[3px] transition-transform',
                ready
                  ? 'border-yellow-300 shadow-[0_0_18px_rgba(255,210,61,.8)] animate-[ringPulse_1.6s_ease-in-out_infinite]'
                  : 'border-white/30 grayscale-[.6] brightness-[.8]',
                'active:scale-95',
              )}
              style={{ background: '#0a0526' }}
            >
              {s.media.avatar && (
                <img src={s.media.avatar} alt={s.bot.name} className="w-full h-full object-cover" draggable={false} />
              )}
              {/* кольцо заряда */}
              <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full -rotate-90">
                <circle cx="20" cy="20" r="17.5" fill="none" stroke="rgba(0,0,0,.55)" strokeWidth="5" />
                <circle
                  cx="20" cy="20" r="17.5" fill="none"
                  stroke={ready ? '#ffd23d' : '#22e6ff'}
                  strokeWidth="5" strokeLinecap="round"
                  strokeDasharray={`${(Math.min(100, s.charge) / 100) * 109.9} 109.9`}
                />
              </svg>
              <span className="absolute bottom-0 inset-x-0 bg-black/65 text-[9px] sm:text-[10px] font-black text-yellow-200 py-px text-center">
                УР.{s.power}
              </span>
            </button>
            <div className="text-[9px] sm:text-[10px] font-black text-center text-cyan-100 leading-tight line-clamp-1">
              {s.bot.name}
            </div>
            <button
              onClick={() => onUpgrade(s.bot.id)}
              disabled={!canUp}
              className={cn(
                'btn-3d text-[9px] sm:text-[10px] px-1.5 py-0.5',
                canUp ? 'bg-gradient-to-b from-fuchsia-500 to-purple-700 text-white' : 'bg-slate-700 text-slate-300',
              )}
            >
              💎 {s.upgradeCost}
            </button>
          </div>
        )
      })}
    </div>
  )
}
