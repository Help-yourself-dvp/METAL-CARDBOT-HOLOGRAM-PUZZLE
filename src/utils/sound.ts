/**
 * Настоящие студийные звуковые эффекты (.mp3) из открытой коллекции
 * phaser3-examples (public/assets/audio/SoundEffects), загруженные локально
 * в public/sfx — same-origin, без CORS-проблем. Никакого 8-битного синтеза.
 */
const SFX_URLS = {
  ping: '/sfx/p-ping.mp3',        // совпадение гемов / перезвон
  pickup: '/sfx/menu_select.mp3', // комбо / подбор
  blaster: '/sfx/blaster.mp3',    // лазер / атака босса
  explosion: '/sfx/explosion.mp3',// взрыв / бустер
  sword: '/sfx/sword.mp3',        // победа / запечатывание карты
} as const

type SfxName = keyof typeof SFX_URLS

interface PlayOpts {
  rate?: number
  volume?: number
  delay?: number
}

class SoundManager {
  muted = false
  private pools = new Map<SfxName, HTMLAudioElement[]>()
  private cursor = new Map<SfxName, number>()
  private preloaded = false

  private pool(name: SfxName): HTMLAudioElement[] {
    let p = this.pools.get(name)
    if (!p) {
      p = []
      for (let i = 0; i < 4; i++) {
        const a = new Audio(SFX_URLS[name])
        a.preload = 'auto'
        p.push(a)
      }
      this.pools.set(name, p)
      this.cursor.set(name, 0)
    }
    return p
  }

  /** Вызывается при первом касании/клике и при старте игры. */
  unlock() {
    if (this.preloaded) return
    this.preloaded = true
    ;(Object.keys(SFX_URLS) as SfxName[]).forEach((n) => this.pool(n))
  }

  play(name: SfxName, opts: PlayOpts = {}) {
    if (this.muted || typeof Audio === 'undefined') return
    const { rate = 1, volume = 0.9, delay = 0 } = opts
    const run = () => {
      const p = this.pool(name)
      const i = (this.cursor.get(name) ?? 0) % p.length
      this.cursor.set(name, i + 1)
      const a = p[i]
      a.currentTime = 0
      a.playbackRate = rate
      a.volume = volume
      void a.play().catch(() => {/* автоплей заблокирован — молча пропускаем */})
    }
    if (delay > 0) setTimeout(run, delay)
    else run()
  }

  // ---- игровые события ----
  playClick() { this.play('pickup', { rate: 1.25, volume: 0.45 }) }
  playSwap() { this.play('ping', { rate: 0.8, volume: 0.45 }) }
  playInvalidSwap() { this.play('blaster', { rate: 0.5, volume: 0.4 }) }
  playMatch(combo: number) {
    this.play('ping', { rate: 1 + Math.min(6, combo) * 0.06, volume: 0.85 })
    if (combo >= 2) this.play('pickup', { rate: 1 + combo * 0.05, volume: 0.7, delay: 60 })
  }
  playIceShatter() { this.play('explosion', { rate: 1.6, volume: 0.4, delay: 60 }) }
  playLaserHit() { this.play('blaster', { rate: 1, volume: 0.65 }) }
  playCoreDrop() { this.play('ping', { rate: 0.6, volume: 0.8 }) }
  playBoosterSkill() {
    this.play('explosion', { rate: 1, volume: 0.9 })
    this.play('blaster', { rate: 1.3, volume: 0.5, delay: 90 })
  }
  playVictoryFanfare() {
    this.play('sword', { rate: 0.9, volume: 0.95 })
    this.play('pickup', { rate: 0.85, volume: 0.8, delay: 180 })
    this.play('ping', { rate: 1.4, volume: 0.7, delay: 420 })
  }
  playSeal() {
    this.play('sword', { rate: 0.75, volume: 0.95 })
    this.play('ping', { rate: 1.6, volume: 0.6, delay: 260 })
  }
}

export const sound = new SoundManager()
