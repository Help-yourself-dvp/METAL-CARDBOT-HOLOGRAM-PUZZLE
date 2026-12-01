/** Canvas-слой эффектов: искры, осколки, снаряды в босса, вспышки. */
export interface FxApi {
  burst(x: number, y: number, color: string, count?: number): void
  shoot(fromX: number, fromY: number, toX: number, toY: number, color: string): void
  ring(x: number, y: number, color: string): void
  clear(): void
}

interface Particle {
  x: number; y: number; vx: number; vy: number
  life: number; max: number; size: number; color: string; kind: 'spark' | 'shard' | 'ring'
}
interface Projectile { x: number; y: number; tx: number; ty: number; color: string; t: number }

export function createFx(canvas: HTMLCanvasElement): FxApi {
  const ctx = canvas.getContext('2d')!
  let parts: Particle[] = []
  let shots: Projectile[] = []
  let raf = 0
  let running = false

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    canvas.width = Math.max(1, Math.floor(r.width * devicePixelRatio))
    canvas.height = Math.max(1, Math.floor(r.height * devicePixelRatio))
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)

  const loop = () => {
    raf = requestAnimationFrame(loop)
    const w = canvas.width / devicePixelRatio
    const h = canvas.height / devicePixelRatio
    ctx.clearRect(0, 0, w, h)

    shots = shots.filter((s) => {
      s.t += 0.09
      const x = s.x + (s.tx - s.x) * Math.min(1, s.t)
      const y = s.y + (s.ty - s.y) * Math.min(1, s.t) - Math.sin(Math.min(1, s.t) * Math.PI) * 26
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const g = ctx.createRadialGradient(x, y, 0, x, y, 12)
      g.addColorStop(0, '#fff')
      g.addColorStop(0.4, s.color)
      g.addColorStop(1, 'transparent')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, 12, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      if (s.t >= 1) {
        burst(x, y, s.color, 10)
        return false
      }
      return true
    })

    parts = parts.filter((p) => {
      p.life -= 1
      if (p.kind === 'ring') {
        const k = 1 - p.life / p.max
        ctx.save()
        ctx.globalAlpha = 1 - k
        ctx.strokeStyle = p.color
        ctx.lineWidth = 3 * (1 - k) + 1
        ctx.beginPath()
        ctx.arc(p.x, p.y, 6 + k * p.size, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
        return p.life > 0
      }
      p.x += p.vx
      p.y += p.vy
      p.vy += p.kind === 'shard' ? 0.42 : 0.12
      p.vx *= 0.985
      const k = p.life / p.max
      ctx.save()
      ctx.globalAlpha = Math.max(0, k)
      ctx.fillStyle = p.color
      if (p.kind === 'shard') {
        ctx.translate(p.x, p.y)
        ctx.rotate(p.life * 0.2)
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7)
      } else {
        ctx.shadowColor = p.color
        ctx.shadowBlur = 8
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * k + 0.6, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
      return p.life > 0
    })

    if (!parts.length && !shots.length) {
      running = false
      cancelAnimationFrame(raf)
      ctx.clearRect(0, 0, w, h)
    }
  }

  const kick = () => {
    if (!running) { running = true; raf = requestAnimationFrame(loop) }
  }

  function burst(x: number, y: number, color: string, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const sp = 1.6 + Math.random() * 4.4
      parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.4,
        life: 26 + Math.random() * 20, max: 46, size: 2 + Math.random() * 3.4,
        color: Math.random() < 0.3 ? '#ffffff' : color, kind: 'spark',
      })
    }
    for (let i = 0; i < 4; i++) {
      parts.push({
        x, y, vx: (Math.random() - 0.5) * 5, vy: -2 - Math.random() * 3,
        life: 30, max: 30, size: 4 + Math.random() * 4, color, kind: 'shard',
      })
    }
    kick()
  }

  return {
    burst,
    shoot(fromX, fromY, toX, toY, color) {
      shots.push({ x: fromX, y: fromY, tx: toX, ty: toY, color, t: 0 })
      kick()
    },
    ring(x, y, color) {
      parts.push({ x, y, vx: 0, vy: 0, life: 26, max: 26, size: 46, color, kind: 'ring' })
      kick()
    },
    clear() { parts = []; shots = []; },
  }
}
