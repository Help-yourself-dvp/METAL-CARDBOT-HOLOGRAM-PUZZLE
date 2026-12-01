import type { Special } from '../game/engine'
import { cn } from '../utils/cn'

export const GEM_STYLES: { body: string; glow: string; name: string }[] = [
  { body: 'radial-gradient(circle at 34% 28%, #ffb3c0 0%, #ff2e5b 42%, #7c0024 100%)', glow: 'rgba(255,60,100,.65)', name: 'Огонь' },
  { body: 'radial-gradient(circle at 34% 28%, #bfe9ff 0%, #1e9bff 42%, #003a7c 100%)', glow: 'rgba(40,160,255,.65)', name: 'Вода' },
  { body: 'radial-gradient(circle at 34% 28%, #fff6c2 0%, #ffc21e 45%, #7c4a00 100%)', glow: 'rgba(255,200,40,.65)', name: 'Молния' },
  { body: 'radial-gradient(circle at 34% 28%, #c9ffd6 0%, #23d461 45%, #00521f 100%)', glow: 'rgba(60,230,120,.6)', name: 'Лист' },
  { body: 'radial-gradient(circle at 34% 28%, #ecd6ff 0%, #9b3dff 45%, #360070 100%)', glow: 'rgba(170,80,255,.65)', name: 'Кристалл' },
]

/** SVG-эмблемы стихий: читаются везде, в отличие от эмодзи. */
const ICON_PATHS = [
  // огонь
  'M12 2c1 4-4 5.5-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.4-2-4.6-.3 1.2-1 1.9-1.8 2.3.5-2.6-.2-5.6-1.2-7.7z',
  // капля
  'M12 2.5S5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z',
  // молния
  'M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2z',
  // лист
  'M20 4c-9 0-15 4-15 11 0 2 .8 3.9 2 5 .3-3.4 2.6-6.7 6-8.5-2.4 2.3-4 5.3-4.3 8.7.9.5 2 .8 3.3.8 6 0 8-6 8-17z',
  // кристалл
  'M12 2 4 9l8 13 8-13-8-7zm0 3.2 4.6 4-4.6 7.6-4.6-7.6 4.6-4z',
]

function GemIcon({ color }: { color: number }) {
  const d = ICON_PATHS[Math.max(0, Math.min(4, color))]
  return (
    <svg viewBox="0 0 24 24" className="w-[58%] h-[58%]" aria-hidden>
      <path d={d} fill="rgba(255,255,255,.95)" stroke="rgba(0,0,0,.35)" strokeWidth="0.8" />
    </svg>
  )
}

function SpecialIcon({ sp }: { sp: string }) {
  if (sp === 'CORE') {
    return (
      <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" aria-hidden>
        <circle cx="12" cy="12" r="5" fill="#fff" />
        <g stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4
            return <line key={i} x1={12 + Math.cos(a) * 7} y1={12 + Math.sin(a) * 7} x2={12 + Math.cos(a) * 10} y2={12 + Math.sin(a) * 10} />
          })}
        </g>
      </svg>
    )
  }
  if (sp === 'RAINBOW') {
    return (
      <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" aria-hidden>
        <path d="M12 2l2.6 6.6L21 11l-6.4 2.4L12 20l-2.6-6.6L3 11l6.4-2.4L12 2z" fill="#fff" />
      </svg>
    )
  }
  return null
}

interface Props {
  color: number
  sp: Special
  selected?: boolean
  hinted?: boolean
  booming?: boolean
  spawning?: boolean
  style?: React.CSSProperties
  onPointerDown?: (e: React.PointerEvent) => void
  onPointerEnter?: (e: React.PointerEvent) => void
}

/** Глянцевый 3D-геm в стиле Royal Match: радиальные градиенты, блик, свечение. */
export default function Gem({ color, sp, selected, hinted, booming, spawning, style, onPointerDown, onPointerEnter }: Props) {
  const s = GEM_STYLES[Math.max(0, color)] ?? GEM_STYLES[0]
  const specialClass =
    sp === 'LINE_H' ? 'special-line' :
    sp === 'LINE_V' ? 'special-linev' :
    sp === 'RAINBOW' ? 'special-rainbow' :
    sp === 'CORE' ? 'special-core' : ''
  return (
    <div
      className={cn('gem', specialClass, selected && 'selected', hinted && 'hinted', booming && 'boom', spawning && 'spawn')}
      style={{
        ...style,
        ['--gem-body' as string]: sp === 'RAINBOW'
          ? 'conic-gradient(#ff2e5b, #ffc21e, #23d461, #1e9bff, #9b3dff, #ff2e5b)'
          : s.body,
        ['--gem-glow' as string]: s.glow,
      }}
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerEnter}
    >
      {(sp === 'LINE_H' || sp === 'LINE_V') && <span className="beam" />}
      <span className="gem-icon">
        {sp ? <SpecialIcon sp={sp} /> : <GemIcon color={color} />}
      </span>
    </div>
  )
}
