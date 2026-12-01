import { useMemo } from 'react'
import type { MediaEntry } from '../media'
import { cn } from '../utils/cn'

interface Props {
  media: MediaEntry
  mode?: 'art' | 'anim'
  className?: string
  /** показывать голо-блик */
  fancy?: boolean
  /** плавающие искры-звёздочки */
  sparkles?: boolean
  children?: React.ReactNode
  imgClassName?: string
}

/**
 * Dual-Layer Hologram Frame: сзади — та же картинка cover + blur(20px) brightness(.65),
 * спереди — хрустящий оригинал contain + тень + металлический кант + фольга + искры.
 */
export default function HoloFrame({ media, mode = 'art', className, fancy = true, sparkles = true, children, imgClassName }: Props) {
  const art = media.art || media.avatar || ''
  const front = mode === 'anim' && media.anim ? media.anim : art
  const sparks = useMemo(
    () => Array.from({ length: 4 }, (_, i) => ({
      left: `${12 + ((i * 29) % 72)}%`,
      top: `${10 + ((i * 37) % 74)}%`,
      delay: `${i * 0.55}s`,
    })),
    [],
  )

  return (
    <div className={cn('holo-frame', className)}>
      <div className="holo-bg" style={{ backgroundImage: `url("${art}")` }} />
      {front ? (
        <img
          src={front}
          alt=""
          draggable={false}
          className={cn('holo-front no-select', imgClassName)}
          loading="lazy"
        />
      ) : (
        <div className="holo-front grid place-items-center text-4xl">🤖</div>
      )}
      {fancy && <div className="holo-sheen" />}
      {fancy && sparkles && sparks.map((s, i) => (
        <span key={i} className="holo-sparkle" style={s} />
      ))}
      {children}
    </div>
  )
}
