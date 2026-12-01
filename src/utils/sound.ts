/** Синтезированный звук на WebAudio — без внешних ассетов. */
class SoundManager {
  muted = false
  private ctx: AudioContext | null = null

  private ac(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext
      if (!AC) return null
      this.ctx = new AC()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  unlock() { this.ac() }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.25, slideTo?: number, delay = 0) {
    if (this.muted) return
    const ctx = this.ac()
    if (!ctx) return
    const t0 = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.05)
  }

  private noise(dur: number, vol = 0.3, hp = 800, delay = 0) {
    if (this.muted) return
    const ctx = this.ac()
    if (!ctx) return
    const t0 = ctx.currentTime + delay
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur))
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = ctx.createBufferSource()
    src.buffer = buf
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = hp
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(vol, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    src.connect(filter).connect(gain).connect(ctx.destination)
    src.start(t0)
  }

  playClick() { this.tone(660, 0.07, 'triangle', 0.18, 880) }
  playSwap() { this.tone(420, 0.1, 'sine', 0.2, 640) }
  playInvalidSwap() { this.tone(180, 0.16, 'sawtooth', 0.16, 120) }
  playMatch(combo: number) {
    const base = 520 * Math.pow(1.12, Math.min(6, combo))
    this.tone(base, 0.14, 'triangle', 0.22, base * 1.5)
    this.tone(base * 1.5, 0.12, 'sine', 0.14, base * 2, 0.05)
    this.noise(0.12, 0.12, 2400)
  }
  playIceShatter() { this.noise(0.3, 0.3, 3200); this.tone(1400, 0.2, 'square', 0.08, 300) }
  playLaserHit() { this.tone(980, 0.12, 'sawtooth', 0.14, 220); this.noise(0.08, 0.1, 1800) }
  playCoreDrop() { this.tone(300, 0.25, 'sine', 0.25, 90); this.tone(600, 0.2, 'triangle', 0.15, 1200, 0.08) }
  playBoosterSkill() {
    this.tone(240, 0.4, 'sawtooth', 0.2, 900)
    this.noise(0.35, 0.22, 1200, 0.05)
    this.tone(1200, 0.3, 'square', 0.1, 2400, 0.12)
  }
  playVictoryFanfare() {
    const seq = [523, 659, 784, 1046, 784, 1046, 1318]
    seq.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.22, undefined, i * 0.12))
    this.noise(0.5, 0.12, 3000, 0.6)
  }
  playSeal() {
    this.tone(1200, 0.7, 'sine', 0.2, 200)
    this.tone(1800, 0.6, 'triangle', 0.12, 400, 0.1)
    this.noise(0.6, 0.16, 2600, 0.15)
  }
}

export const sound = new SoundManager()
