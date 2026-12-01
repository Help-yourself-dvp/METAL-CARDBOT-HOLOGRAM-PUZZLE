import type { Special } from '../game/engine'
import { cn } from '../utils/cn'

/**
 * 5 уникальных силиконовых «конфет» в стиле Royal Match:
 * у каждого цвета СВОЙ силуэт (шестигранник, щит-капля, лист, звезда, ромб),
 * сплошные перенасыщенные градиенты, грани и верхний блик.
 */
export const GEM_STYLES: { name: string; shape: string; body: string; glow: string }[] = [
  {
    name: 'Огонь', shape: 'ruby',
    body: 'radial-gradient(circle at 36% 26%, #ffd3da 0%, #ff2450 42%, #a3002a 78%, #6d001c 100%)',
    glow: 'rgba(255,40,90,.8)',
  },
  {
    name: 'Вода', shape: 'shield',
    body: 'radial-gradient(circle at 36% 26%, #d2f0ff 0%, #1291ff 44%, #00499f 80%, #002d63 100%)',
    glow: 'rgba(30,150,255,.8)',
  },
  {
    name: 'Природа', shape: 'leaf',
    body: 'radial-gradient(circle at 36% 26%, #dcffdf 0%, #14cf52 44%, #006423 80%, #003d15 100%)',
    glow: 'rgba(40,225,110,.75)',
  },
  {
    name: 'Молния', shape: 'star',
    body: 'radial-gradient(circle at 36% 26%, #fff9cf 0%, #ffb800 46%, #8a4d00 80%, #5c3300 100%)',
    glow: 'rgba(255,190,30,.8)',
  },
  {
    name: 'Плазма', shape: 'diamond',
    body: 'radial-gradient(circle at 36% 26%, #f2d8ff 0%, #9430ff 44%, #43008c 80%, #2a0057 100%)',
    glow: 'rgba(165,75,255,.8)',
  },
]

/** SVG-эмблема стихии в центре гема. */
const ICON_PATHS = [
  'M12 2c1 4-4 5.5-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.4-2-4.6-.3 1.2-1 1.9-1.8 2.3.5-2.6-.2-5.6-1.2-7.7z',
  'M12 2.5S5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z',
  'M20 4c-9 0-15 4-15 11 0 2 .8 3.9 2 5 .3-3.4 2.6-6.7 6-8.5-2.4 2.3-4 5.3-4.3 8.7.9.5 2 .8 3.3.8 6 0 8-6 8-17z',
  'M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2z',
  'M12 2 4 9l8 13 8-13-8-7zm0 3.2 4.6 4-4.6 7.6-4.6-7.6 4.6-4z',
]

function GemIcon({ color }: { color: number }) {
  const d = ICON_PATHS[Math.max(0, Math.min(4, color))]
  return (
    <svg viewBox="0 0 24 24" className="w-[46%] h-[46%]" aria-hidden>
      <path d={d} fill="rgba(255,255,255,.96)" stroke="rgba(0,0,0,.4)" strokeWidth="0.9" />
    </svg>
  )
}

function SpecialIcon({ sp }: { sp: string }) {
  if (sp === 'CORE') {
    return (
      <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" aria-hidden>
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
      <svg viewBox="0 0 24 24" className="w-[60%] h-[60%]" aria-hidden>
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
  onPointerDown?: (e: React.PointerEvent) => void
  onPointerEnter?: (e: React.PointerEvent) => void
}

export default function Gem({ color, sp, selected, hinted, booming, spawning, onPointerDown, onPointerEnter }: Props) {
  const s = GEM_STYLES[Math.max(0, Math.min(4, color))]
  const specialClass =
    sp === 'LINE_H' ? 'special-line' :
    sp === 'LINE_V' ? 'special-linev' :
    sp === 'RAINBOW' ? 'special-rainbow' :
    sp === 'CORE' ? 'special-core' : ''
  return (
    <div
      className={cn('gem', selected && 'selected', hinted && 'hinted', booming && 'boom', spawning && 'spawn')}
      style={{ ['--gem-glow' as string]: s.glow }}
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerEnter}
    >
      <div
        className={cn('gem-body', sp === 'CORE' ? 'shape-core' : sp === 'RAINBOW' ? 'shape-star' : `shape-${s.shape}`, specialClass)}
        style={{ ['--gem-body' as string]: sp === 'RAINBOW' ? 'conic-gradient(#ff2450, #ffb800, #14cf52, #1291ff, #9430ff, #ff2450)' : s.body }}
      >
        {(sp === 'LINE_H' || sp === 'LINE_V') && <span className="beam" />}
        <span className="gem-icon">
          {sp ? <SpecialIcon sp={sp} /> : <GemIcon color={color} />}
        </span>
      </div>
    </div>
  )
}
