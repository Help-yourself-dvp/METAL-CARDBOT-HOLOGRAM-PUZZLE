/**
 * Авто-загрузка ВСЕХ медиа из папки images/.
 *
 * Скрипт scripts/build_media.py сканирует images/ и складывает:
 *  - оптимизированные веб-версии в public/media/** (отдаются как статика),
 *  - манифест public/media/manifest.json со списком КАЖДОГО исходного файла.
 * Исходники также доступны напрямую по /images/<имя> (см. vite.config.ts),
 * поэтому ни одна ссылка не может «побиться».
 */
import type { Cardbot } from './data/roster'

export interface MediaEntry {
  art?: string | null
  avatar?: string | null
  anim?: string | null
  gif?: string | null
  animSmall?: string | null
  source?: string | null
  frames?: number
}

export interface Manifest {
  generatedAt: string
  arts: Record<string, MediaEntry>
  anims: Record<string, MediaEntry>
  posters: Record<string, string>
  sources: { file: string; url: string; known: boolean; kind: 'art' | 'anim' }[]
}

let cache: Manifest | null = null

export async function loadManifest(): Promise<Manifest> {
  if (cache) return cache
  const res = await fetch('/media/manifest.json')
  cache = (await res.json()) as Manifest
  return cache
}

/** Медиа конкретного кардбота: арт + анимация + аватар (или медальон из MC1). */
export function mediaFor(m: Manifest, bot: Cardbot): MediaEntry {
  if (bot.face) {
    const face = `/media/faces/face-${String(bot.face).padStart(2, '0')}.webp`
    return { art: face, avatar: face, anim: null, gif: null }
  }
  const slug = bot.mediaSlug ?? bot.id
  const art = m.arts[slug]
  const anim = m.anims[slug]
  return {
    art: anim?.art ?? art?.art ?? null,
    avatar: anim?.avatar ?? art?.avatar ?? null,
    anim: anim?.anim ?? null,
    gif: anim?.gif ?? null,
    animSmall: anim?.animSmall ?? null,
    source: anim?.source ?? art?.source ?? null,
    frames: anim?.frames,
  }
}

/** Есть ли у героя и статичный арт, и танец? */
export const hasBoth = (e: MediaEntry) => Boolean(e.art && (e.anim || e.gif))
