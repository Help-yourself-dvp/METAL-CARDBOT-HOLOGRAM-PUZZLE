import { DIFFICULTIES, type Difficulty } from '../data/roster'
import { LEVELS } from '../data/levels'
import { cn } from '../utils/cn'

interface Props {
  level: number
  onLevel: (n: number) => void
  difficulty: Difficulty
  onDifficulty: (d: Difficulty) => void
  moves: number | null
  score: number
  timer: number | null
  crystals: number
  muted: boolean
  onMute: () => void
  onPause: () => void
  onAlbum: () => void
  arena: string
}

const chip = 'rounded-xl px-2.5 py-1 bg-black/45 border-2 border-white/25 backdrop-blur-sm'

export default function Hud(p: Props) {
  return (
    <header className="relative z-20 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-2 pt-2 pb-1">
      <div className="flex items-center gap-2 mr-1">
        <span className="text-2xl">🤖</span>
        <div className="leading-none">
          <div className="font-display text-sm sm:text-base bg-gradient-to-r from-cyan-300 via-yellow-200 to-fuchsia-400 bg-clip-text text-transparent drop-shadow">
            МЕТАЛ КАРДБОТ
          </div>
          <div className="text-[9px] sm:text-[10px] font-black tracking-[0.22em] text-cyan-200/90">ОХОТНИКИ ЗА КАРТАМИ</div>
        </div>
      </div>

      <label className={cn(chip, 'flex items-center gap-1 text-[11px] font-black text-cyan-100')}>
        УРОВ.
        <select
          value={p.level}
          onChange={(e) => p.onLevel(Number(e.target.value))}
          className="bg-transparent font-black text-yellow-200 outline-none"
        >
          {LEVELS.map((l) => (
            <option key={l.n} value={l.n} className="text-black">{l.n}. {l.arena}</option>
          ))}
        </select>
      </label>

      <div className={cn(chip, 'flex items-center gap-0.5')}>
        {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => (
          <button
            key={d}
            onClick={() => p.onDifficulty(d)}
            title={DIFFICULTIES[d].desc}
            className={cn(
              'rounded-lg px-1.5 py-0.5 text-[11px] font-black transition-all',
              p.difficulty === d ? 'text-black shadow' : 'text-white/60 hover:text-white',
            )}
            style={p.difficulty === d ? { background: DIFFICULTIES[d].color } : undefined}
          >
            {DIFFICULTIES[d].emoji}
          </button>
        ))}
      </div>

      <div className={cn(chip, 'text-[11px] font-black text-white tabular-nums')}>
        {p.moves === null ? '♾️ ходы' : `👟 ${p.moves}`}
      </div>
      <div className={cn(chip, 'text-[11px] font-black text-yellow-200 tabular-nums')}>⭐ {p.score}</div>
      {p.timer !== null && (
        <div className={cn(chip, 'text-[11px] font-black tabular-nums', p.timer <= 15 ? 'text-red-300 animate-pulse' : 'text-cyan-200')}>
          ⏱ {Math.floor(p.timer / 60)}:{String(p.timer % 60).padStart(2, '0')}
        </div>
      )}
      <div className={cn(chip, 'text-[11px] font-black text-fuchsia-200 tabular-nums')}>💎 {p.crystals}</div>

      <div className="flex items-center gap-1">
        <button onClick={p.onAlbum} title="Альбом карт" className={cn(chip, 'text-[13px] hover:scale-110 transition-transform')}>📖</button>
        <button onClick={p.onMute} title="Звук" className={cn(chip, 'text-[13px] hover:scale-110 transition-transform')}>{p.muted ? '🔇' : '🔊'}</button>
        <button onClick={p.onPause} title="Пауза" className={cn(chip, 'text-[13px] hover:scale-110 transition-transform')}>⏸️</button>
      </div>
    </header>
  )
}
