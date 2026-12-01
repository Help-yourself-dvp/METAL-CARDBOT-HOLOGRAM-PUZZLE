import { memo, useEffect, useRef, useState } from 'react'
import { COLS, ROWS, type Board } from '../game/engine'
import type { MediaEntry } from '../media'
import Gem from './Gem'
import { cn } from '../utils/cn'

interface Props {
  board: Board
  selected: number | null
  hint: [number, number] | null
  booming: Set<number>
  spawning: Set<number>
  cracking: Set<number>
  media: MediaEntry            // арт напарника ПОД сеткой
  revealRatio: number          // 0..1 — сколько пластин разбито (для яркости фона)
  onCellDown: (i: number, e: React.PointerEvent) => void
  onCellEnter: (i: number, e: React.PointerEvent) => void
  onBoardUp: () => void
  shakeKey: number
}

const CW = 100 / COLS
const CH = 100 / ROWS

/**
 * Поле матч-3: настоящий кардбот под сеткой, сверху — энерго-пластины
 * (frosted, backdrop-blur 16px) и глянцевые 3D-гемы.
 * Гемы позиционируются по id клетки, поэтому свапы и падения анимируются.
 */
function BoardView({ board, selected, hint, booming, spawning, cracking, media, revealRatio, onCellDown, onCellEnter, onBoardUp, shakeKey }: Props) {
  const art = media.art || media.avatar || ''
  const [shaking, setShaking] = useState(false)
  const lastDrag = useRef(-1)
  const onDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.buttons === 0) return
    if (e.pointerType !== 'touch' && e.buttons === 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    const c = Math.min(COLS - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * COLS)))
    const r = Math.min(ROWS - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * ROWS)))
    const i = r * COLS + c
    if (i !== lastDrag.current) {
      lastDrag.current = i
      onCellEnter(i, e)
    }
  }
  useEffect(() => {
    if (!shakeKey) return
    setShaking(true)
    const t = setTimeout(() => setShaking(false), 320)
    return () => clearTimeout(t)
  }, [shakeKey])
  return (
    <div
      className={cn(
        'relative aspect-square w-full rounded-2xl overflow-hidden no-select',
        'border-[3px] border-cyan-200/70 shadow-[0_0_0_5px_rgba(34,230,255,.25),0_18px_50px_rgba(0,0,0,.6),inset_0_0_40px_rgba(0,0,0,.5)]',
        shaking && 'shake-soft',
      )}
      style={{ touchAction: 'none' }}
      onPointerUp={(e) => { lastDrag.current = -1; onBoardUp() }}
      onPointerLeave={onBoardUp}
      onPointerMove={onDragMove}
      onPointerCancel={() => { lastDrag.current = -1; onBoardUp() }}
    >
      {/* настоящий кардбот под сеткой */}
      <div className="absolute inset-0 bg-[#0a0526]">
        <div
          className="absolute inset-[-8%] bg-cover bg-center"
          style={{ backgroundImage: `url("${art}")`, filter: `blur(${7 - revealRatio * 7}px) brightness(${0.48 + revealRatio * 0.42}) saturate(1.25)` }}
        />
        <img
          src={art}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain"
          style={{ filter: `drop-shadow(0 6px 14px rgba(0,0,0,.7)) brightness(${0.66 + revealRatio * 0.44})`, opacity: 0.62 + revealRatio * 0.38 }}
        />
      </div>

      {/* энерго-пластины (слой под гемами) */}
      {board.map((cell, i) =>
        cell.ice > 0 ? (
          <div
            key={`plate-${i}`}
            className={cn('lock-plate', cracking.has(i) && 'cracked')}
            style={{
              position: 'absolute',
              left: `${(i % COLS) * CW}%`,
              top: `${Math.floor(i / COLS) * CH}%`,
              width: `${CW}%`,
              height: `${CH}%`,
              opacity: cell.ice === 2 ? 1 : 0.8,
            }}
          />
        ) : null,
      )}

      {/* гемы (слой сверху, key = id клетки для плавных перемещений) */}
      {board.map((cell, i) =>
        cell.c >= 0 || cell.sp ? (
          <div
            key={cell.id}
            className="absolute"
            style={{
              left: `${(i % COLS) * CW}%`,
              top: `${Math.floor(i / COLS) * CH}%`,
              width: `${CW}%`,
              height: `${CH}%`,
              transition: 'top 0.19s cubic-bezier(.3,1.3,.5,1), left 0.13s ease',
              zIndex: 3,
            }}
          >
            <Gem
              color={cell.c}
              sp={cell.sp}
              selected={selected === i}
              hinted={hint !== null && (hint[0] === i || hint[1] === i)}
              booming={booming.has(i)}
              spawning={spawning.has(i)}
              onPointerDown={(e) => onCellDown(i, e)}
              onPointerEnter={(e) => onCellEnter(i, e)}
            />
          </div>
        ) : null,
      )}

      {/* голо-блик по контуру поля */}
      <div className="pointer-events-none absolute inset-0 rounded-2xl holo-sheen opacity-50" style={{ zIndex: 6 }} />
    </div>
  )
}

export default memo(BoardView)
