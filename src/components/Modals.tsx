import { useEffect, useMemo, useRef, useState } from 'react'
import { CARDBOTS, DIFFICULTIES, botById, type Cardbot, type Difficulty } from '../data/roster'
import { LEVELS } from '../data/levels'
import type { Manifest, MediaEntry } from '../media'
import { hasBoth, mediaFor } from '../media'
import HoloFrame from './HoloFrame'
import { cn } from '../utils/cn'

const Veil = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('fixed inset-0 z-50 modal-veil grid place-items-center p-3 overflow-y-auto nice-scroll', className)}>
    {children}
  </div>
)

/* ============================== СТАРТ ============================== */
export function StartModal({ manifest, difficulty, onDifficulty, level, onLevel, onPlay, unlocked }: {
  manifest: Manifest
  difficulty: Difficulty
  onDifficulty: (d: Difficulty) => void
  level: number
  onLevel: (n: number) => void
  onPlay: () => void
  unlocked: number
}) {
  const partner = botById(LEVELS[level - 1].partner)
  const media = mediaFor(manifest, partner)
  return (
    <Veil>
      <div className="panel-glass rounded-3xl max-w-lg w-full p-5 sm:p-7 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-25 bg-cover bg-center" style={{ backgroundImage: `url("${manifest.posters.intro}")` }} />
        <div className="relative">
          <div className="font-display text-3xl sm:text-4xl bg-gradient-to-b from-yellow-200 via-orange-300 to-fuchsia-500 bg-clip-text text-transparent drop-shadow-[0_4px_0_rgba(0,0,0,.45)]">
            МЕТАЛ КАРДБОТ
          </div>
          <div className="font-display text-lg sm:text-xl text-cyan-200 tracking-[0.3em] mt-1">ОХОТНИКИ ЗА КАРТАМИ</div>

          <div className="my-4 mx-auto w-40 h-40 sm:w-48 sm:h-48">
            <HoloFrame media={media} mode="art" className="w-full h-full" />
          </div>
          <div className="text-sm font-black text-white">
            Твой напарник на уровне {level}: <span style={{ color: partner.color }}>{partner.name}</span>
          </div>
          <div className="text-[11px] text-cyan-100/80 mt-0.5">{partner.bio}</div>

          <div className="grid grid-cols-3 gap-2 mt-4">
            {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => onDifficulty(d)}
                className={cn(
                  'btn-3d p-2 text-left transition-all',
                  difficulty === d ? 'scale-[1.04]' : 'opacity-75',
                )}
                style={{ background: `linear-gradient(160deg, ${DIFFICULTIES[d].color}dd, ${DIFFICULTIES[d].color}66)` }}
              >
                <div className="text-sm text-black">{DIFFICULTIES[d].emoji} {DIFFICULTIES[d].label}</div>
                <div className="text-[9px] leading-tight text-black/80 font-bold mt-1">{DIFFICULTIES[d].desc}</div>
              </button>
            ))}
          </div>

          <label className="mt-3 flex items-center justify-center gap-2 text-[12px] font-black text-cyan-100">
            Уровень
            <select value={level} onChange={(e) => onLevel(Number(e.target.value))} className="bg-black/50 border-2 border-cyan-300/50 rounded-lg px-2 py-1 font-black text-yellow-200">
              {LEVELS.map((l) => (
                <option key={l.n} value={l.n} disabled={l.n > unlocked}>
                  {l.n > unlocked ? '🔒 ' : ''}{l.n}. {l.arena}
                </option>
              ))}
            </select>
          </label>

          <button
            onClick={onPlay}
            className="btn-3d mt-4 w-full py-3 text-xl bg-gradient-to-b from-lime-300 via-green-400 to-emerald-600 text-white"
          >
            ▶ В БОЙ!
          </button>
        </div>
      </div>
    </Veil>
  )
}

/* ============================== ПАУЗА / МАЛО ХОДОВ ============================== */
export function PauseModal({ onResume, onRestart, onAlbum, onHome }: {
  onResume: () => void; onRestart: () => void; onAlbum: () => void; onHome: () => void
}) {
  return (
    <Veil>
      <div className="panel-glass rounded-3xl w-full max-w-xs p-6 text-center">
        <div className="font-display text-2xl text-cyan-200">ПАУЗА</div>
        <div className="text-[11px] text-cyan-100/70 mt-1 mb-4">Кардботы пьют энергон… и ждут тебя!</div>
        <div className="grid gap-2">
          <button onClick={onResume} className="btn-3d py-2.5 bg-gradient-to-b from-lime-300 to-emerald-600 text-white">▶ ПРОДОЛЖИТЬ</button>
          <button onClick={onAlbum} className="btn-3d py-2.5 bg-gradient-to-b from-cyan-300 to-blue-600 text-white">📖 АЛЬБОМ КАРТ</button>
          <button onClick={onRestart} className="btn-3d py-2.5 bg-gradient-to-b from-yellow-300 to-orange-600 text-white">🔄 ЗАНОВО</button>
          <button onClick={onHome} className="btn-3d py-2.5 bg-gradient-to-b from-fuchsia-400 to-purple-700 text-white">🏠 В ШТАБ</button>
        </div>
      </div>
    </Veil>
  )
}

export function LowEnergyModal({ crystals, onBuy, onRestart }: { crystals: number; onBuy: () => void; onRestart: () => void }) {
  const cost = 40
  return (
    <Veil>
      <div className="panel-glass rounded-3xl w-full max-w-xs p-6 text-center">
        <div className="text-4xl">🪫</div>
        <div className="font-display text-xl text-yellow-200 mt-2">ЭНЕРГИЯ НА ИСХОДЕ!</div>
        <div className="text-[12px] text-cyan-100/80 mt-1 mb-4">Ходы кончились. Добавь +6 ходов и докажи, что ты чемпион!</div>
        <div className="grid gap-2">
          <button onClick={onBuy} disabled={crystals < cost} className="btn-3d py-2.5 bg-gradient-to-b from-cyan-300 to-blue-600 text-white">
            ⚡ +6 ХОДОВ за 💎 {cost}
          </button>
          <button onClick={onRestart} className="btn-3d py-2.5 bg-gradient-to-b from-yellow-300 to-orange-600 text-white">🔄 ЗАНОВО</button>
        </div>
      </div>
    </Veil>
  )
}

/* ============================== АЛЬБОМ ============================== */
export function AlbumModal({ manifest, unlockedBots, onOpen, onClose }: {
  manifest: Manifest
  unlockedBots: Set<string>
  onOpen: (id: string) => void
  onClose: () => void
}) {
  return (
    <Veil>
      <div className="panel-glass rounded-3xl w-full max-w-2xl p-4 sm:p-6">
        <div className="flex items-center justify-between mb-3">
          <div className="font-display text-xl text-cyan-200">📖 АЛЬБОМ ОХОТНИКА</div>
          <div className="text-[11px] font-black text-yellow-200">{unlockedBots.size} / {CARDBOTS.length}</div>
          <button onClick={onClose} className="btn-3d px-3 py-1 bg-gradient-to-b from-rose-400 to-red-700 text-white">✕</button>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-[62vh] overflow-y-auto nice-scroll pr-1">
          {CARDBOTS.map((b) => {
            const open = unlockedBots.has(b.id)
            const media = mediaFor(manifest, b)
            return (
              <button
                key={b.id}
                onClick={() => open && onOpen(b.id)}
                className={cn('relative aspect-[3/4] rounded-xl overflow-hidden transition-transform', open ? 'hover:scale-105' : 'cursor-not-allowed')}
              >
                <HoloFrame media={media} mode="art" fancy={open} className="w-full h-full">
                  {!open && <div className="absolute inset-0 z-10 bg-black/78 backdrop-blur-[3px] grid place-items-center text-3xl">🔒</div>}
                </HoloFrame>
                <div className="absolute bottom-0 inset-x-0 z-10 bg-black/65 text-[10px] font-black text-white py-0.5 text-center">
                  {open ? b.name : '???'}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </Veil>
  )
}

/* ============================== ГОЛО-КАРТА ============================== */
export function CardModal({ manifest, bot, onClose, isNew, onNext }: {
  manifest: Manifest
  bot: Cardbot
  onClose: () => void
  isNew?: boolean
  onNext?: () => void
}) {
  const media = mediaFor(manifest, bot)
  const [mode, setMode] = useState<'art' | 'anim'>('art')
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const ref = useRef<HTMLDivElement>(null)

  const canAnim = Boolean(media.anim || media.gif)
  // GIF включается ТОЛЬКО по кнопке «Анимация / Танец»
  useEffect(() => { setMode('art') }, [bot.id, canAnim])

  const onMove = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    setTilt({ x: -py * 22, y: px * 26 })
  }

  return (
    <Veil>
      <div className="w-full max-w-md text-center">
        {isNew && (
          <div className="font-display text-2xl text-yellow-200 mb-2 animate-bounce drop-shadow-[0_0_18px_rgba(255,210,61,.8)]">
            🎉 НОВАЯ МЕТАЛ-КАРТА!
          </div>
        )}
        <div
          ref={ref}
          onPointerMove={onMove}
          onPointerLeave={() => setTilt({ x: 0, y: 0 })}
          className="card-3d relative mx-auto w-[290px] sm:w-[340px] aspect-[3/4.4]"
          style={{ transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
        >
          <HoloFrame media={media} mode={hasBoth(media) ? mode : 'art'} sparkles={false} className="w-full h-full">
            <div className="foil-rainbow" />
            {/* шапка карты */}
            <div className="absolute top-2 inset-x-2 z-10 flex items-center justify-between">
              <span className="font-display text-sm text-white text-stroke-dark">{bot.name}</span>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full text-black" style={{ background: bot.color }}>{bot.element}</span>
            </div>
            {/* статы */}
            <div className="absolute bottom-2 inset-x-2 z-10 panel-glass rounded-xl p-2 grid grid-cols-4 gap-1">
              {([['СИЛА', bot.stats.power, '💥'], ['СКОРОСТЬ', bot.stats.speed, '💨'], ['БРОНЯ', bot.stats.armor, '🛡️'], ['КОМБО', bot.stats.combo, '🔥']] as const).map(([label, v, ic]) => (
                <div key={label} className="text-center">
                  <div className="text-[12px]">{ic}</div>
                  <div className="h-1.5 rounded-full bg-black/60 overflow-hidden mt-0.5">
                    <div className="h-full rounded-full" style={{ width: `${v * 10}%`, background: bot.color }} />
                  </div>
                  <div className="text-[8px] font-black text-cyan-100 mt-0.5">{label}</div>
                </div>
              ))}
            </div>
          </HoloFrame>
        </div>

        <div className="mt-2 text-[12px] font-bold text-cyan-100/90 italic">«{bot.bio}»</div>
        <div className="mt-1 text-[11px] font-black text-yellow-200">Приём: {bot.skillName}</div>

        {hasBoth(media) && (
          <div className="mt-3 inline-flex rounded-2xl bg-black/50 border-2 border-cyan-300/40 p-1 gap-1">
            <button
              onClick={() => setMode('art')}
              className={cn('btn-3d px-3 py-1.5 text-[11px]', mode === 'art' ? 'bg-gradient-to-b from-cyan-300 to-blue-600 text-white' : 'bg-transparent text-cyan-200/70 border-transparent shadow-none')}
            >
               Карта (статика)
            </button>
            <button
              onClick={() => setMode('anim')}
              className={cn('btn-3d px-3 py-1.5 text-[11px]', mode === 'anim' ? 'bg-gradient-to-b from-fuchsia-400 to-purple-700 text-white' : 'bg-transparent text-cyan-200/70 border-transparent shadow-none')}
            >
              🕺 Анимация / Танец
            </button>
          </div>
        )}

        <div className="mt-4 flex justify-center gap-2">
          {onNext && (
            <button onClick={onNext} className="btn-3d px-5 py-2.5 bg-gradient-to-b from-lime-300 to-emerald-600 text-white">▶ СЛЕДУЮЩИЙ УРОВЕНЬ</button>
          )}
          <button onClick={onClose} className="btn-3d px-5 py-2.5 bg-gradient-to-b from-cyan-300 to-blue-600 text-white">В АЛЬБОМ</button>
        </div>
      </div>
    </Veil>
  )
}

/* ============================== КАТСЦЕНА БИТВЫ ============================== */
export function CutsceneModal({ manifest, partner, boss, onDone }: {
  manifest: Manifest
  partner: Cardbot
  boss: Cardbot
  onDone: () => void
}) {
  const [phase, setPhase] = useState(0)
  const pMedia = mediaFor(manifest, partner)
  const bMedia = mediaFor(manifest, boss)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  useEffect(() => {
    const steps: [number, () => void][] = [
      [900, () => setPhase(1)],    // рывок и спидлайны
      [2100, () => setPhase(2)],   // столкновение лучей
      [3600, () => setPhase(3)],   // молнии-слэшы
      [4900, () => setPhase(4)],   // вихрь запечатывания
      [7000, () => doneRef.current()],
    ]
    const ts = steps.map(([ms, fn]) => setTimeout(fn, ms))
    return () => ts.forEach(clearTimeout)
  }, [])

  const slashes = useMemo(() => Array.from({ length: 5 }, (_, i) => ({
    top: `${14 + i * 16}%`,
    left: '-10%',
    right: '-10%',
    ['--slash-rot' as string]: `${-24 + i * 12}deg`,
    animationDelay: `${i * 0.09}s`,
  })), [])

  return (
    <div
      className={cn('fixed inset-0 z-[60] overflow-hidden', phase === 2 && 'shake-hard')}
      style={{ background: 'radial-gradient(90% 70% at 50% 42%, #331177 0%, #1b0a4d 45%, #07021a 100%)' }}
    >
      {/* энергетические кольца арены */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vmin] h-[120vmin] rounded-full arena-ring opacity-30" />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vmin] h-[80vmin] rounded-full arena-ring opacity-40" style={{ animationDelay: '-1s' }} />
      {/* спидлайны */}
      {(phase === 1 || phase === 3) && <div className="absolute inset-0 speedlines" />}
      {/* встречный титр */}
      {phase <= 1 && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <span className="font-display text-6xl sm:text-8xl text-yellow-200 text-stroke-dark animate-pulse">VS</span>
        </div>
      )}
      {/* вспышки */}
      {phase >= 2 && <div className="absolute inset-0 bg-white/10 animate-pulse" />}

      {/* бойцы */}
      <div className={cn('absolute left-[4%] top-1/2 -translate-y-1/2 w-[38vmin] h-[38vmin] transition-all duration-700',
        phase === 0 && 'scale-75 -translate-x-[30vw] opacity-0',
        phase === 1 && 'scale-110 translate-x-0',
        phase >= 2 && 'translate-x-[6vw] scale-105',
        phase === 4 && 'translate-x-0 scale-90 opacity-80')}>
        <HoloFrame media={pMedia} mode="art" className="w-full h-full" fancy={false} />
        <div className="text-center font-display text-cyan-200 text-stroke-dark mt-1">{partner.name}</div>
      </div>
      <div className={cn('absolute right-[4%] top-1/2 -translate-y-1/2 w-[38vmin] h-[38vmin] transition-all duration-700',
        phase === 0 && 'scale-75 translate-x-[30vw] opacity-0',
        phase === 1 && 'scale-110 translate-x-0',
        phase >= 2 && '-translate-x-[6vw] scale-105',
        phase === 4 && 'scale-[.2] rotate-[720deg] opacity-0 transition-all duration-[1600ms]')}>
        <HoloFrame media={bMedia} mode="art" className="w-full h-full" fancy={false} />
        <div className="text-center font-display text-rose-300 text-stroke-dark mt-1">{boss.name}</div>
      </div>

      {/* столкновение лучей */}
      {phase >= 2 && phase < 4 && (
        <>
          <div className="beam-l text-cyan-300" style={{ color: '#22e6ff' }} />
          <div className="beam-r text-rose-400" style={{ color: '#ff3d6e' }} />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full bg-white blur-xl animate-ping" />
        </>
      )}

      {/* слэшы-молнии */}
      {phase === 3 && slashes.map((s, i) => <div key={i} className="slash" style={s} />)}

      {/* вихрь запечатывания */}
      {phase === 4 && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="seal-vortex w-[70vmin] h-[70vmin] rounded-full" />
          <div className="absolute font-display text-2xl sm:text-4xl text-yellow-200 text-stroke-dark animate-pulse text-center px-4">
            МЕТАЛ-КАРТА:<br />ЗАПЕЧАТАТЬ!
          </div>
        </div>
      )}

      <button onClick={() => doneRef.current()} className="absolute bottom-3 right-3 text-[11px] font-black text-white/50 hover:text-white">
        ПРОПУСТИТЬ ▶▶
      </button>
    </div>
  )
}
