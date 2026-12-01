import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ArenaBackdrop from './components/ArenaBackdrop'
import BoardView from './components/BoardView'
import BossPanel from './components/BossPanel'
import BoostersBar, { type BoosterSlot } from './components/BoostersBar'
import CrystalFrame from './components/CrystalFrame'
import Hud from './components/Hud'
import { AlbumModal, CardModal, CutsceneModal, LowEnergyModal, PauseModal, StartModal } from './components/Modals'
import { LEVELS, OBJECTIVE_TEXT } from './data/levels'
import { CARDBOTS, DIFFICULTIES, botById, type Difficulty } from './data/roster'
import {
  COLS, ROWS, collapse, coresOnBoard, explodeMatches, findHint, findMatches, makeBoard, skillCells, spawnCore, swapCells,
  type Board, type BoomEvent,
} from './game/engine'
import { createFx, type FxApi } from './game/fx'
import { GEM_STYLES } from './components/Gem'
import { loadManifest, mediaFor, type Manifest } from './media'
import { sound } from './utils/sound'

const LS_KEY = 'mcb_hunters_v1'
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

interface Save {
  unlocked: number
  crystals: number
  powers: Record<string, number>
  captured: string[]
  muted: boolean
  difficulty: Difficulty
}

const defaultSave: Save = { unlocked: 1, crystals: 250, powers: {}, captured: [], muted: false, difficulty: 'EASY' }

function loadSave(): Save {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return { ...defaultSave, ...JSON.parse(raw) }
  } catch { /* приватный режим и т.п. */ }
  return { ...defaultSave }
}

interface Popup { id: number; text: string; x: number; y: number; color: string; size: number }

const COMBO_WORDS = ['', '', 'СУПЕР-КОМБО!', 'МЕГА-ВЗРЫВ!', 'УЛЬТРА-УДАР!', 'МЕТАЛ-ШТОРМ!!']

export default function App() {
  const [manifest, setManifest] = useState<Manifest | null>(null)
  const [save, setSave] = useState<Save>(loadSave)
  const [screen, setScreen] = useState<'title' | 'play'>('title')

  const [level, setLevel] = useState(1)
  const levelDef = LEVELS[level - 1]
  const partner = botById(levelDef.partner)
  const boss = botById(levelDef.boss)
  const diff = DIFFICULTIES[save.difficulty]

  // --- игровое состояние ---
  const [board, setBoard] = useState<Board>(() => makeBoard(LEVELS[0].ice))
  const [movesLeft, setMovesLeft] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [timer, setTimer] = useState<number | null>(null)
  const [bossHp, setBossHp] = useState(levelDef.bossHp)
  const [bossHpMax, setBossHpMax] = useState(levelDef.bossHp)
  const [coresGot, setCoresGot] = useState(0)
  const [hitSignal, setHitSignal] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [hint, setHint] = useState<[number, number] | null>(null)
  const [booming, setBooming] = useState<Set<number>>(new Set())
  const [spawning, setSpawning] = useState<Set<number>>(new Set())
  const [cracking, setCracking] = useState<Set<number>>(new Set())
  const [shakeKey, setShakeKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [charges, setCharges] = useState<Record<string, number>>({})
  const [popups, setPopups] = useState<Popup[]>([])

  const [modal, setModal] = useState<null | 'pause' | 'low' | 'album'>(null)
  const [lowReason, setLowReason] = useState<'moves' | 'time'>('moves')
  const [cutscene, setCutscene] = useState(false)
  const [cardView, setCardView] = useState<{ id: string; isNew: boolean } | null>(null)

  const playRef = useRef<HTMLDivElement>(null)
  const boardWrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fxRef = useRef<FxApi | null>(null)
  const popupId = useRef(1)
  const pressed = useRef<number | null>(null)

  useEffect(() => { loadManifest().then(setManifest) }, [])

  // отладочный хук для автотестов: текущее поле и подсказка
  useEffect(() => {
    ;(window as any).__mcb = { ...((window as any).__mcb ?? {}), board, hint: findHint(board), level, bossHp }
  }, [board, level, bossHp])
  useEffect(() => { canvasRef.current && (fxRef.current = createFx(canvasRef.current)) }, [manifest, screen])
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(save))
    sound.muted = save.muted
  }, [save])

  const pMedia = manifest ? mediaFor(manifest, partner) : null
  const bMedia = manifest ? mediaFor(manifest, boss) : null

  const iceTotal = useMemo(() => {
    let n = 0
    for (const c of board) if (c.ice > 0) n++
    return n
  }, [board])
  const iceStart = levelDef.ice
  const progress =
    levelDef.objective === 'ICE_REVEAL' ? (iceStart > 0 ? 1 - Math.min(1, iceTotal / iceStart) : 1) :
    levelDef.objective === 'BOSS_DUEL' ? 1 - Math.max(0, bossHp) / bossHpMax :
    Math.min(1, coresGot / levelDef.cores)

  /* ---------------- запуск уровня ---------------- */
  const startLevel = useCallback((n: number, difficulty?: Difficulty) => {
    const def = LEVELS[n - 1]
    const d = DIFFICULTIES[difficulty ?? save.difficulty]
    const b0 = makeBoard(def.ice)
    if (def.objective === 'CORE_DROP') spawnCore(b0)
    setLevel(n)
    setBoard(b0)
    setMovesLeft(d.moves)
    setTimer(d.timer)
    setScore(0)
    setBossHp(def.bossHp)
    setBossHpMax(def.bossHp)
    setCoresGot(0)
    setSelected(null)
    setHint(null)
    setBooming(new Set())
    setSpawning(new Set())
    setCracking(new Set())
    setPopups([])
    setBusy(false)
    setModal(null)
    setCutscene(false)
    setCardView(null)
    setRevealed(false)
    setScreen('play')
    sound.playClick()
  }, [save.difficulty])

  /* ---------------- попапы и fx ---------------- */
  const cellCenter = useCallback((i: number) => {
    const wrap = boardWrapRef.current
    const play = playRef.current
    if (!wrap || !play) return { x: 0, y: 0 }
    const wr = wrap.getBoundingClientRect()
    const pr = play.getBoundingClientRect()
    const r = Math.floor(i / COLS), c = i % COLS
    return {
      x: wr.left - pr.left + ((c + 0.5) / COLS) * wr.width,
      y: wr.top - pr.top + ((r + 0.5) / ROWS) * wr.height,
    }
  }, [])

  const addPopup = useCallback((text: string, x: number, y: number, color: string, size = 22) => {
    const id = popupId.current++
    setPopups((p) => [...p, { id, text, x, y, color, size }])
    setTimeout(() => setPopups((p) => p.filter((q) => q.id !== id)), 1050)
  }, [])

  /* ---------------- бустеры ---------------- */
  const boosterSlots: BoosterSlot[] = useMemo(() => {
    if (!manifest) return []
    const ids = [levelDef.partner, CARDBOTS[(level + 4) % CARDBOTS.length].id, CARDBOTS[(level + 9) % CARDBOTS.length].id]
    const uniq = [...new Set(ids)]
    return uniq.slice(0, 3).map((id) => {
      const bot = botById(id)
      const power = save.powers[id] ?? 1
      return {
        bot,
        media: mediaFor(manifest, bot),
        charge: charges[id] ?? 40,
        power,
        upgradeCost: 60 * power,
      }
    })
  }, [manifest, levelDef.partner, level, charges, save.powers])

  /* ---------------- цикл совпадений ---------------- */
  const resolveWithGroups = useCallback(async (b: Board, initial: ReturnType<typeof findMatches>, comboStart = 1) => {
    let combo = comboStart
    let groups = initial
    let totalSteps = 0
    let totalDamage = 0
    let totalCores = 0

    while (groups.length) {
      totalSteps++
      const ev: BoomEvent = explodeMatches(b, groups, combo)
      // визуал взрыва
      setBooming(new Set(ev.cells))
      if (ev.iceHits.length) setCracking(new Set(ev.iceHits))
      sound.playMatch(combo)
      if (ev.iceBroken.length) setTimeout(() => sound.playIceShatter(), 90)

      // снаряды в босса из нескольких камней
      const bossEl = document.getElementById('boss-anchor')
      const play = playRef.current
      if (bossEl && play) {
        const br = bossEl.getBoundingClientRect()
        const pr = play.getBoundingClientRect()
        const tx = br.left - pr.left + br.width / 2
        const ty = br.top - pr.top + br.height / 2
        ev.cells.filter((_, k) => k % 3 === 0).slice(0, 5).forEach((i, k) => {
          const { x, y } = cellCenter(i)
          setTimeout(() => fxRef.current?.shoot(x, y, tx, ty, GEM_STYLES[Math.max(0, b[i].c >= 0 ? b[i].c : combo % 5)].glow), k * 55)
        })
        setTimeout(() => { setHitSignal((h) => h + 1); sound.playLaserHit() }, 220)
      }
      // искры по клеткам
      ev.cells.filter((_, k) => k % 2 === 0).forEach((i) => {
        const { x, y } = cellCenter(i)
        fxRef.current?.burst(x, y, GEM_STYLES[Math.max(0, Math.min(4, b[i].c))].glow, 8)
      })

      totalDamage += ev.damage
      totalCores += ev.cores.length

      // попап комбо
      if (combo >= 2) {
        const mid = ev.cells[Math.floor(ev.cells.length / 2)]
        const { x, y } = cellCenter(mid)
        addPopup(COMBO_WORDS[Math.min(combo, 5)] ?? 'МЕГА-ВЗРЫВ!', x, y, combo >= 4 ? '#ffd23d' : '#7cf5ff', 20 + combo * 3)
      }

      await sleep(230)
      setBooming(new Set())
      setCracking(new Set())
      setBoard([...b])

      const { spawned } = collapse(b)
      setSpawning(new Set(spawned))
      setBoard([...b])
      await sleep(240)
      setSpawning(new Set())

      combo++
      groups = findMatches(b)
    }

    setScore((s) => s + totalSteps * 35 * Math.max(1, combo - 1))
    setBossHp((hp) => Math.max(0, hp - totalDamage))
    if (totalCores) { setCoresGot((c) => c + totalCores); sound.playCoreDrop() }
    setCharges((ch) => {
      const next = { ...ch }
      for (const slot of boosterSlots) next[slot.bot.id] = Math.min(100, (next[slot.bot.id] ?? 40) + 16 + totalSteps * 5)
      return next
    })
    return { totalSteps, totalDamage, totalCores }
  }, [addPopup, cellCenter, boosterSlots])

  const resolveBoard = useCallback(
    (b: Board, comboStart = 1) => resolveWithGroups(b, findMatches(b), comboStart),
    [resolveWithGroups],
  )

  /** Держим одно МЕТАЛ-ядро на поле для цели CORE_DROP. */
  const ensureCore = useCallback((b: Board) => {
    if (LEVELS[level - 1].objective !== 'CORE_DROP') return
    if (coresOnBoard(b) === 0) spawnCore(b)
  }, [level])

  /* ---------------- проверка победы/поражения ---------------- */
  const checkEnd = useCallback((b: Board, hp: number, cores: number, moves: number | null, t: number | null) => {
    const def = LEVELS[level - 1]
    const iceLeft = b.filter((c) => c.ice > 0).length
    const won =
      (def.objective === 'ICE_REVEAL' && iceLeft === 0) ||
      (def.objective === 'BOSS_DUEL' && hp <= 0) ||
      (def.objective === 'CORE_DROP' && cores >= def.cores)
    if (won) { triggerVictory(); return true }
    if (moves !== null && moves <= 0) { setLowReason('moves'); setModal('low'); sound.playInvalidSwap(); return true }
    if (t !== null && t <= 0) { setLowReason('time'); setModal('low'); sound.playInvalidSwap(); return true }
    return false
  }, [level])

  const triggerVictory = useCallback(() => {
    const def = LEVELS[level - 1]
    const mul = DIFFICULTIES[save.difficulty].rewardMul
    const gained = Math.round((120 + level * 15) * mul)
    setSave((s) => ({
      ...s,
      crystals: s.crystals + gained,
      unlocked: Math.max(s.unlocked, Math.min(LEVELS.length, level + 1)),
      captured: s.captured.includes(def.boss) ? s.captured : [...s.captured, def.boss],
    }))
    sound.playVictoryFanfare()
    setRevealed(true)
    setTimeout(() => setCutscene(true), 1500)
  }, [level, save.difficulty])

  useEffect(() => {
    ;(window as any).__mcb = { ...((window as any).__mcb ?? {}), win: triggerVictory }
  }, [triggerVictory])

  /* ---------------- ход игрока ---------------- */
  const trySwap = useCallback(async (a: number, d: number) => {
    if (busy) return
    setBusy(true)
    setSelected(null)
    setHint(null)
    const b = [...board]
    swapCells(b, a, d)
    sound.playSwap()
    setBoard(b)
    await sleep(170)
    if (findMatches(b).length === 0 && !b[a].sp && !b[d].sp) {
      swapCells(b, a, d)
      sound.playInvalidSwap()
      setBoard([...b])
      setShakeKey((k) => k + 1)
      await sleep(160)
      setBusy(false)
      return
    }
    const nextMoves = movesLeft === null ? null : movesLeft - 1
    setMovesLeft(nextMoves)
    // спецкамни активируются свапом
    const groups = findMatches(b)
    for (const i of [a, d]) {
      const sp = b[i].sp
      if (sp && sp !== 'CORE') groups.push({ cells: [i], color: Math.max(0, b[i].c), len: 3, horizontal: true })
    }
    await resolveWithGroups(b, groups)
    ensureCore(b)
    setBoard([...b])
    await sleep(120)
    setBusy(false)
    endCheckRef.current = { moves: nextMoves }
  }, [board, busy, movesLeft, resolveWithGroups, ensureCore])

  const endCheckRef = useRef<{ moves: number | null } | null>(null)

  useEffect(() => {
    if (!endCheckRef.current || busy || screen !== 'play' || modal || cutscene || cardView) return
    const { moves } = endCheckRef.current
    endCheckRef.current = null
    checkEnd(board, bossHp, coresGot, moves, timer)
  }, [board, bossHp, coresGot, timer, busy, modal, cutscene, cardView, screen, checkEnd])

  /* ---------------- указатель ---------------- */
  const onCellDown = useCallback((i: number, e: React.PointerEvent) => {
    e.preventDefault()
    sound.unlock()
    if (busy || modal || cutscene || cardView || screen !== 'play') return
    pressed.current = i
    if (selected === null) { setSelected(i); sound.playClick(); return }
    if (selected === i) { setSelected(null); return }
    const r1 = Math.floor(selected / COLS), c1 = selected % COLS
    const r2 = Math.floor(i / COLS), c2 = i % COLS
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1) void trySwap(selected, i)
    else setSelected(i)
  }, [busy, modal, cutscene, cardView, screen, selected, trySwap])

  const onCellEnter = useCallback((i: number, e: React.PointerEvent) => {
    if (pressed.current === null || busy) return
    if (e.buttons === 0 && e.pointerType === 'mouse') { pressed.current = null; return }
    const a = pressed.current
    const r1 = Math.floor(a / COLS), c1 = a % COLS
    const r2 = Math.floor(i / COLS), c2 = i % COLS
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1) {
      pressed.current = null
      void trySwap(a, i)
    }
  }, [busy, trySwap])

  /* ---------------- таймер и подсказки ---------------- */
  useEffect(() => {
    if (screen !== 'play' || modal || cutscene || cardView || timer === null) return
    const t = setInterval(() => setTimer((v) => (v === null ? null : Math.max(0, v - 1))), 1000)
    return () => clearInterval(t)
  }, [screen, modal, cutscene, cardView, timer === null])

  useEffect(() => {
    if (timer === 0 && screen === 'play' && !modal && !cutscene) {
      setLowReason('time'); setModal('low')
    }
  }, [timer, screen, modal, cutscene])

  useEffect(() => {
    if (screen !== 'play' || modal || cutscene || cardView || busy) { setHint(null); return }
    const sec = diff.hintSec ?? 8
    const t = setTimeout(() => setHint(findHint(board)), sec * 1000)
    return () => clearTimeout(t)
  }, [board, screen, modal, cutscene, cardView, busy, diff.hintSec])

  const useBooster = useCallback(async (botId: string) => {
    if (busy || modal || cutscene || cardView) return
    const slot = boosterSlots.find((s) => s.bot.id === botId)
    if (!slot) return
    const free = save.difficulty === 'EASY'
    if (!free && (charges[botId] ?? 0) < 100) { sound.playInvalidSwap(); return }
    setBusy(true)
    setHint(null)
    if (!free) setCharges((c) => ({ ...c, [botId]: 0 }))
    sound.playBoosterSkill()
    const b = [...board]
    const cells = skillCells(b, slot.bot.skill, slot.power)
    addPopup(`💥 ${slot.bot.skillName.toUpperCase()}!`, 0, 0, slot.bot.color, 24)
    // попап по центру поля
    setPopups((p) => p.map((q) => (q.text.includes(slot.bot.skillName.toUpperCase()) ? { ...q, x: 0, y: 0 } : q)))
    const groups = [{ cells, color: b[cells[0]]?.c ?? 0, len: 3, horizontal: true }]
    const ev = explodeMatches(b, groups, 2)
    setBooming(new Set(ev.cells))
    setCracking(new Set(ev.iceHits))
    cells.forEach((i, k) => {
      const { x, y } = cellCenter(i)
      setTimeout(() => fxRef.current?.burst(x, y, slot.bot.color, 10), k * 12)
    })
    await sleep(260)
    setBooming(new Set())
    setCracking(new Set())
    setBoard([...b])
    collapse(b)
    setBoard([...b])
    setBossHp((hp) => Math.max(0, hp - ev.damage - slot.power * 20))
    setScore((s) => s + 60 * slot.power)
    await sleep(240)
    await resolveBoard(b, 2)
    ensureCore(b)
    setBoard([...b])
    setBusy(false)
    endCheckRef.current = { moves: movesLeft }
  }, [boosterSlots, charges, save.difficulty, board, busy, modal, cutscene, cardView, addPopup, cellCenter, resolveBoard, movesLeft, ensureCore])

  const upgradeBooster = useCallback((botId: string) => {
    const power = save.powers[botId] ?? 1
    const cost = 60 * power
    if (save.crystals < cost || power >= 5) return
    sound.playClick()
    setSave((s) => ({ ...s, crystals: s.crystals - cost, powers: { ...s.powers, [botId]: power + 1 } }))
  }, [save])

  /* ---------------- рендер ---------------- */
  if (!manifest || !pMedia || !bMedia) {
    return (
      <div className="h-dvh grid place-items-center arena-bg">
        <div className="text-center">
          <div className="text-5xl animate-bounce">🤖</div>
          <div className="font-display text-cyan-200 mt-3 animate-pulse">ЗАГРУЗКА АРЕНЫ…</div>
        </div>
      </div>
    )
  }

  const unlockedBots = new Set<string>([
    ...LEVELS.slice(0, save.unlocked).map((l) => l.partner),
    ...save.captured,
  ])

  const obj = OBJECTIVE_TEXT[levelDef.objective]
  const objLabel =
    levelDef.objective === 'ICE_REVEAL' ? `${obj.emoji} Пластины: ${iceTotal} ост.` :
    levelDef.objective === 'CORE_DROP' ? `${obj.emoji} Ядра: ${coresGot}/${levelDef.cores}` :
    `${obj.emoji} Сними щит босса!`

  return (
    <div className="relative h-dvh overflow-hidden no-select">
      <ArenaBackdrop />

      <div className="relative z-10 flex h-full flex-col">
        <Hud
          level={level}
          onLevel={(n) => { setScreen('title'); setLevel(n) }}
          difficulty={save.difficulty}
          onDifficulty={(d) => setSave((s) => ({ ...s, difficulty: d }))}
          moves={movesLeft}
          score={score}
          timer={timer}
          crystals={save.crystals}
          muted={save.muted}
          onMute={() => setSave((s) => ({ ...s, muted: !s.muted }))}
          onPause={() => setModal('pause')}
          onAlbum={() => setModal('album')}
          arena={levelDef.arena}
        />

        {/* баннер цели */}
        <div className="relative z-10 mx-auto mt-1 max-w-[560px] px-3">
          <div className="panel-glass rounded-xl px-3 py-1.5 text-center">
            <div className="font-display text-[13px] sm:text-sm text-yellow-200">{obj.emoji} {obj.title}</div>
            <div className="text-[10px] text-cyan-100/80 font-bold">{obj.hint}</div>
          </div>
        </div>

        {/* игровая колонка */}
        <main ref={playRef} className="relative z-10 mx-auto flex w-full max-w-[560px] flex-1 flex-col items-center gap-2 px-2 py-2 min-h-0">
          <BossPanel bot={boss} media={bMedia} hp={bossHp} maxHp={bossHpMax} hitSignal={hitSignal} objectiveLabel={objLabel} />

          <div
            className="flex w-full items-stretch gap-2"
            style={{ width: 'min(96vw, 560px, max(300px, calc(100dvh - 396px)))' }}
          >
            <div ref={boardWrapRef} className="min-w-0 flex-1">
              <BoardView
                board={board}
                selected={selected}
                hint={hint}
                booming={booming}
                spawning={spawning}
                cracking={cracking}
                media={pMedia}
                revealed={revealed}
                onCellDown={onCellDown}
                onCellEnter={onCellEnter}
                onBoardUp={() => { pressed.current = null }}
                shakeKey={shakeKey}
              />
            </div>
            <div className="w-[70px] sm:w-[102px] shrink-0">
              <CrystalFrame media={pMedia} progress={progress} done={revealed} title={partner.name} />
            </div>
          </div>

          {/* canvas эффектов поверх колонки */}
          <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-30 h-full w-full" />
          {/* попапы комбо */}
          {popups.map((p) => (
            <div
              key={p.id}
              className="combo-pop text-stroke-dark"
              style={{ left: p.x || '50%', top: p.y || '42%', color: p.color, fontSize: p.size, transform: 'translate(-50%,-50%)' }}
            >
              {p.text}
            </div>
          ))}
        </main>

        <BoostersBar
          slots={boosterSlots}
          crystals={save.crystals}
          easyFree={save.difficulty === 'EASY'}
          onUse={useBooster}
          onUpgrade={upgradeBooster}
        />
      </div>

      {/* ------- модалки ------- */}
      {screen === 'title' && (
        <StartModal
          manifest={manifest}
          difficulty={save.difficulty}
          onDifficulty={(d) => setSave((s) => ({ ...s, difficulty: d }))}
          level={level}
          onLevel={setLevel}
          onPlay={() => startLevel(level)}
          unlocked={save.unlocked}
        />
      )}
      {modal === 'pause' && (
        <PauseModal
          onResume={() => setModal(null)}
          onRestart={() => startLevel(level)}
          onAlbum={() => setModal('album')}
          onHome={() => { setModal(null); setScreen('title') }}
        />
      )}
      {modal === 'low' && (
        <LowEnergyModal
          crystals={save.crystals}
          onBuy={() => {
            if (save.crystals < 40) return
            setSave((s) => ({ ...s, crystals: s.crystals - 40 }))
            setMovesLeft((m) => (m === null ? null : m + 6))
            if (lowReason === 'time') setTimer((t) => (t === null ? null : t + 30))
            setModal(null)
            sound.playClick()
          }}
          onRestart={() => startLevel(level)}
        />
      )}
      {modal === 'album' && (
        <AlbumModal
          manifest={manifest}
          unlockedBots={unlockedBots}
          onOpen={(id) => setCardView({ id, isNew: false })}
          onClose={() => setModal(null)}
        />
      )}
      {cutscene && (
        <CutsceneModal
          manifest={manifest}
          partner={partner}
          boss={boss}
          onDone={() => { setCutscene(false); setCardView({ id: boss.id, isNew: true }); sound.playSeal() }}
        />
      )}
      {cardView && (
        <CardModal
          manifest={manifest}
          bot={botById(cardView.id)}
          isNew={cardView.isNew}
          onClose={() => { setCardView(null); if (screen === 'play') setModal('album') }}
          onNext={cardView.isNew && level < LEVELS.length ? () => startLevel(level + 1) : undefined}
        />
      )}
    </div>
  )
}
