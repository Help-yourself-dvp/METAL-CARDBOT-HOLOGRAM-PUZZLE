import type { MediaEntry } from '../media'
import { cn } from '../utils/cn'

interface Props {
  media: MediaEntry
  progress: number   // 0..1 — прогресс уровня
  done: boolean
  title: string
}

/**
 * Выделенная кристальная рамка рядом с полем: хранит статичный арт напарника
 * под слоем льда. Лёд тает по мере прогресса уровня; после победы рамка сияет.
 */
export default function CrystalFrame({ media, progress, done, title }: Props) {
  const art = media.art || media.avatar || ''
  const frost = Math.max(0, Math.min(1, 1 - progress))
  return (
    <div
      className={cn(
        'holo-frame relative h-full w-full',
        done && 'shadow-[0_0_0_3px_#ffd23d,0_0_26px_rgba(255,210,61,.8)]',
      )}
    >
      <img src={art} alt={title} draggable={false} className="absolute inset-0 w-full h-full object-cover" />
      <div className="holo-sheen" />
      {frost > 0.01 && (
        <div className="crystal-frost" style={{ height: `${frost * 100}%` }} />
      )}
      <div className="absolute bottom-0 inset-x-0 z-10 bg-black/70 py-0.5 text-center">
        <div className="text-[8px] sm:text-[9px] font-black text-cyan-100 leading-tight px-0.5 truncate">{title}</div>
        <div className="text-[8px] sm:text-[9px] font-black text-yellow-200 tabular-nums">
          {done ? '✨ ОТКРЫТ!' : `${Math.round(progress * 100)}%`}
        </div>
      </div>
    </div>
  )
}
