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
  media: MediaEntry            // арт напарника (показывается только после победы)
  revealed: boolean            // уровень выполнен — открыть арт под сеткой
  onCellDown: (i: number, e: React.PointerEvent) => void
  onCellEnter: (i: number, e: React.PointerEvent) => void
  onBoardUp: () => void
  shakeKey: number
}

const CW = 100 / COLS
const CH = 100 / ROWS

/**
 * Поле матч-3 в стиле Royal Match: чистые тёмные сланцевые клетки (шахматка),
 * сверху — сочные 3D-гемы и энерго-пластины. Фоновая картинка НЕ просвечивает
 * сквозь клетки: арт напарника открывается только после победы уровня.
 */
function BoardView({ board, selected, hint, booming, spawning, cracking, media, revealed, onCellDown, onCellEnter, onBoardUp, shakeKey }: Props) {
  const art = media.art || media.avatar || ''
  const [shaking, setShaking] = useState(false)
  const lastDrag = useRef(-1)
  useEffect(() => {
    if (!shakeKey) return
    setShaking(true)
    const t = setTimeout(() => setShaking(false), 320)
    return () => clearTimeout(t)
  }, [shakeKey])

  const onDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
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

  return (
    <div
      className={cn(
        'relative aspect-square w-full rounded-2xl overflow-hidden no-select bg-[#0d1526]',
        'border-[3px] border-cyan-200/60 shadow-[0_0_0_5px_rgba(34,230,255,.2),0_18px_50px_rgba(0,0,0,.65),inset_0_0_40px_rgba(0,0,0,.6)]',
        shaking && 'shake-soft',
      )}
      style={{ touchAction: 'none' }}
      onPointerUp={(e) => { lastDrag.current = -1; onBoardUp() }}
      onPointerLeave={onBoardUp}
      onPointerMove={onDragMove}
      onPointerCancel={() => { lastDrag.current = -1; onBoardUp() }}
    >
      {/* чистые сланцевые клетки-шахматка */}
      {board.map((_, i) => {
        const r = Math.floor(i / COLS)
        const c = i % COLS
        return (
          <div
            key={`tile-${i}`}
            className="cell-tile"
            style={{
              position: 'absolute',
              left: `${c * CW}%`,
              top: `${r * CH}%`,
              width: `${CW}%`,
              height: `${CH}%`,
              background: (r + c) % 2 === 0 ? 'rgba(15, 23, 42, 0.92)' : 'rgba(30, 41, 59, 0.92)',
            }}
          />
        )
      })}

      {/* арт напарника — только когда уровень выполнен */}
      {revealed && (
        <img
          src={art}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain animate-[gemSpawn_.5s_ease] z-[1]"
          style={{ filter: 'drop-shadow(0 0 24px rgba(124,245,255,.8)) saturate(1.2)' }}
        />
      )}

      {/* энерго-пластины (поверх гемов, без «плюсов») */}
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
              opacity: cell.ice === 2 ? 1 : 0.82,
            }}
          />
        ) : null,
      )}

      {/* гемы (key = id клетки: свапы и падения анимируются) */}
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
      <div className="pointer-events-none absolute inset-0 rounded-2xl holo-sheen opacity-40" style={{ zIndex: 6 }} />
    </div>
  )
}

export default memo(BoardView)
