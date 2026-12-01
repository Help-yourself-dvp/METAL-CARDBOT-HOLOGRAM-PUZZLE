/** Чистая логика матч-3 «МЕТАЛ КАРДБОТ». Без React — только данные. */

export const COLS = 8
export const ROWS = 8
export const COLORS = 5

export type Special = 'LINE_H' | 'LINE_V' | 'RAINBOW' | 'CORE' | null

export interface Cell {
  id: number
  c: number        // 0..COLORS-1, -1 = пусто
  sp: Special
  ice: number      // 0 = открыто, 1..2 = энерго-пластина
}

export type Board = Cell[]

let nextId = 1
const rnd = (n: number) => Math.floor(Math.random() * n)

export const idx = (r: number, c: number) => r * COLS + c
export const rowOf = (i: number) => Math.floor(i / COLS)
export const colOf = (i: number) => i % COLS

export function makeCell(c: number, sp: Special = null, ice = 0): Cell {
  return { id: nextId++, c, sp, ice }
}

/** Новое поле без готовых совпадений и ходов-«призраков». */
export function makeBoard(iceCount: number): Board {
  const b: Board = []
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      let color = rnd(COLORS)
      let guard = 0
      while (guard++ < 20 && wouldMatch(b, r, c, color)) color = rnd(COLORS)
      b.push(makeCell(color))
    }
  }
  // ледяные пластины — случайными пятнами в верхней половине
  let placed = 0
  let guard = 0
  while (placed < iceCount && guard++ < 500) {
    const i = rnd(Math.floor(ROWS * 0.75) * COLS)
    if (b[i].ice === 0 && !b[i].sp) { b[i] = { ...b[i], ice: 1 + (Math.random() < 0.3 ? 1 : 0) }; placed++ }
  }
  if (!findHint(b)) return makeBoard(iceCount)
  return b
}

function wouldMatch(b: Board, r: number, c: number, color: number): boolean {
  const at = (rr: number, cc: number) => (rr < 0 || cc < 0 || rr >= ROWS || cc >= COLS ? -2 : b[idx(rr, cc)].c)
  return (at(r, c - 1) === color && at(r, c - 2) === color) || (at(r - 1, c) === color && at(r - 2, c) === color)
}

export interface MatchGroup {
  cells: number[]
  color: number
  len: number
  horizontal: boolean
}

/** Все совпадения 3+ (RAINBOW и CORE считаются джокерами своего цвета не будут). */
export function findMatches(b: Board): MatchGroup[] {
  const groups: MatchGroup[] = []
  // горизонтали
  for (let r = 0; r < ROWS; r++) {
    let run = 1
    for (let c = 1; c <= COLS; c++) {
      const cur = c < COLS ? b[idx(r, c)] : null
      const prev = b[idx(r, c - 1)]
      const same = !!cur && cur.c >= 0 && cur.c === prev.c && !cur.sp && !prev.sp
      if (same) run++
      else {
        if (run >= 3 && prev.c >= 0) groups.push({ cells: Array.from({ length: run }, (_, k) => idx(r, c - run + k)), color: prev.c, len: run, horizontal: true })
        run = 1
      }
    }
  }
  // вертикали
  for (let c = 0; c < COLS; c++) {
    let run = 1
    for (let r = 1; r <= ROWS; r++) {
      const cur = r < ROWS ? b[idx(r, c)] : null
      const prev = b[idx(r - 1, c)]
      const same = !!cur && cur.c >= 0 && cur.c === prev.c && !cur.sp && !prev.sp
      if (same) run++
      else {
        if (run >= 3 && prev.c >= 0) groups.push({ cells: Array.from({ length: run }, (_, k) => idx(r - run + k, c)), color: prev.c, len: run, horizontal: false })
        run = 1
      }
    }
  }
  return groups
}

export interface BoomEvent {
  cells: number[]        // взорванные клетки
  iceHits: number[]      // пластины, получившие удар
  iceBroken: number[]    // пластины, разбитые полностью
  cores: number[]        // ядра, дошедшие до низа
  damage: number         // урон боссу
  combo: number
  specialsSpawned: { i: number; sp: Special }[]
}

/**
 * Взрыв совпадений с цепочками спецкамней.
 * Мутирует board, возвращает событие для анимации.
 */
export function explodeMatches(b: Board, groups: MatchGroup[], combo: number): BoomEvent {
  const toClear = new Set<number>()
  const spawn: { i: number; sp: Special }[] = []

  const queue: number[] = []
  for (const g of groups) {
    for (const i of g.cells) toClear.add(i)
    // создание спецкамня: 4 в ряд → линия, 5+ → радуга
    if (g.len >= 5) spawn.push({ i: g.cells[Math.floor(g.len / 2)], sp: 'RAINBOW' })
    else if (g.len === 4) spawn.push({ i: g.cells[Math.floor(g.len / 2)], sp: g.horizontal ? 'LINE_V' : 'LINE_H' })
    // триггеры спецкамней внутри совпадения
    for (const i of g.cells) if (b[i].sp) queue.push(i)
  }

  const trigger = (i: number) => {
    const sp = b[i].sp
    if (!sp || toClear.has(i) && sp === null) return
    if (sp === 'LINE_H') for (let c = 0; c < COLS; c++) toClear.add(idx(rowOf(i), c))
    if (sp === 'LINE_V') for (let r = 0; r < ROWS; r++) toClear.add(idx(r, colOf(i)))
    if (sp === 'RAINBOW') {
      const target = mostCommonColor(b, toClear)
      for (let k = 0; k < b.length; k++) if (b[k].c === target && !b[k].sp) toClear.add(k)
    }
    if (sp === 'CORE') { /* ядро считается ниже */ }
  }
  while (queue.length) {
    const i = queue.pop()!
    const sp = b[i].sp
    trigger(i)
    // цепная реакция: спецкамни, попавшие в зону взрыва
    for (const k of toClear) if (b[k].sp && b[k].sp !== 'CORE' && !queue.includes(k) && k !== i) queue.push(k)
  }

  // ядра: взрыв ядра или достижение нижнего ряда
  const cores: number[] = []
  for (const i of toClear) if (b[i].sp === 'CORE') cores.push(i)
  for (let c = 0; c < COLS; c++) {
    const i = idx(ROWS - 1, c)
    if (b[i].sp === 'CORE' && !cores.includes(i)) { cores.push(i); toClear.add(i) }
  }

  const iceHits: number[] = []
  const iceBroken: number[] = []
  for (const i of toClear) {
    // пластины бьются и от взрыва НА них, и от взрыва рядом (соседи)
    for (const n of neighbors(i)) if (b[n].ice > 0 && !iceHits.includes(n)) iceHits.push(n)
    if (b[i].ice > 0 && !iceHits.includes(i)) iceHits.push(i)
  }
  for (const n of iceHits) {
    b[n] = { ...b[n], ice: b[n].ice - 1 }
    if (b[n].ice === 0) iceBroken.push(n)
  }

  let cleared = 0
  for (const i of toClear) {
    if (b[i].c >= 0 || b[i].sp) cleared++
    b[i] = { ...b[i], c: -1, sp: null }
  }
  // спецкамни, которые создались, остаются на поле
  for (const s of spawn) {
    if (toClear.has(s.i)) b[s.i] = { ...b[s.i], c: s.sp === 'RAINBOW' ? 0 : groups[0].color, sp: s.sp }
  }

  const damage = cleared * (9 + combo * 3)
  return { cells: [...toClear], iceHits, iceBroken, cores, damage, combo, specialsSpawned: spawn }
}

function neighbors(i: number): number[] {
  const r = rowOf(i), c = colOf(i)
  const out: number[] = []
  if (r > 0) out.push(idx(r - 1, c))
  if (r < ROWS - 1) out.push(idx(r + 1, c))
  if (c > 0) out.push(idx(r, c - 1))
  if (c < COLS - 1) out.push(idx(r, c + 1))
  return out
}

function mostCommonColor(b: Board, extra: Set<number>): number {
  const count = new Array(COLORS).fill(0)
  for (const cell of b) if (cell.c >= 0 && !cell.sp) count[cell.c]++
  let best = 0
  for (let k = 1; k < COLORS; k++) if (count[k] > count[best]) best = k
  return best
}

/** Гравитация + досыпка. Возвращает список перемещений для анимации падения. */
export function collapse(b: Board): { moves: { id: number; from: number; to: number }[]; spawned: number[] } {
  const moves: { id: number; from: number; to: number }[] = []
  const spawned: number[] = []
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1
    for (let r = ROWS - 1; r >= 0; r--) {
      const i = idx(r, c)
      if (b[i].c >= 0 || b[i].sp) {
        const t = idx(write, c)
        if (t !== i) { moves.push({ id: b[i].id, from: i, to: t }); b[t] = b[i]; b[i] = makeCell(-1) }
        write--
      }
    }
    for (let r = write; r >= 0; r--) {
      const i = idx(r, c)
      b[i] = makeCell(rnd(COLORS))
      spawned.push(i)
    }
  }
  return { moves, spawned }
}

export function swapCells(b: Board, a: number, d: number) {
  const t = b[a]
  b[a] = b[d]
  b[d] = t
}

/** Подсказка: первый валидный ход. */
export function findHint(b: Board): [number, number] | null {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      for (const [dr, dc] of [[0, 1], [1, 0]] as const) {
        const r2 = r + dr, c2 = c + dc
        if (r2 >= ROWS || c2 >= COLS) continue
        const a = idx(r, c), d = idx(r2, c2)
        if (b[a].sp === 'CORE' || b[d].sp === 'CORE') continue
        swapCells(b, a, d)
        const ok = findMatches(b).length > 0
        swapCells(b, a, d)
        if (ok) return [a, d]
      }
    }
  }
  return null
}

/** Доспавн МЕТАЛ-ядра сверху (цель CORE_DROP). */
export function spawnCore(b: Board): boolean {
  const cols = Array.from({ length: COLS }, (_, c) => c).sort(() => Math.random() - 0.5)
  for (const c of cols) {
    const i = idx(0, c)
    if (b[i].ice === 0 && !b[i].sp) {
      b[i] = { ...b[i], c: -1, sp: 'CORE' }
      return true
    }
  }
  return false
}

export const coresOnBoard = (b: Board) => b.filter((cell) => cell.sp === 'CORE').length

/** Паттерны бустеров-перков. */
export function skillCells(b: Board, skill: string, power: number): number[] {
  const out = new Set<number>()
  const mid = idx(3, 3)
  const add = (i: number) => { if (i >= 0 && i < b.length) out.add(i) }
  const ring = (cr: number, cc: number, rad: number) => {
    for (let r = cr - rad; r <= cr + rad; r++) for (let c = cc - rad; c <= cc + rad; c++)
      if (r >= 0 && c >= 0 && r < ROWS && c < COLS) add(idx(r, c))
  }
  switch (skill) {
    case 'cross3': ring(3, 3, 1 + (power >= 3 ? 1 : 0)); break
    case 'rows2': for (let c = 0; c < COLS; c++) { add(idx(2, c)); add(idx(3, c)); if (power >= 3) add(idx(4, c)) } break
    case 'cols2': for (let r = 0; r < ROWS; r++) { add(idx(r, 2)); add(idx(r, 4)); if (power >= 3) add(idx(r, 5)) } break
    case 'diagonals': for (let k = 0; k < ROWS; k++) { add(idx(k, k)); add(idx(k, COLS - 1 - k)) } break
    case 'blades': for (let k = 1; k < ROWS - 1; k++) { add(idx(k, k)); add(idx(k, COLS - 1 - k)); if (power >= 2) { add(idx(k, k + 1)); add(idx(k, COLS - 2 - k)) } } break
    case 'crossBig': for (let k = 0; k < ROWS; k++) { add(idx(3, k)); add(idx(k, 4)); if (power >= 3) add(idx(k, 3)) } break
    case 'trainCross': for (let k = 0; k < COLS; k++) add(idx(4, k)); for (let k = 0; k < ROWS; k++) add(idx(k, 3)); break
    case 'bottom2': for (let c = 0; c < COLS; c++) { add(idx(ROWS - 1, c)); add(idx(ROWS - 2, c)) } break
    case 'checker': for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if ((r + c) % 2 === 0 && r < 4 + power) add(idx(r, c)); break
    case 'random12': { let n = 0; let g = 0; while (n < 10 + power * 2 && g++ < 300) { const i = rnd(b.length); if (!out.has(i)) { out.add(i); n++ } } break }
    case 'twoColors': { const cs = [0, 2]; for (let i = 0; i < b.length; i++) if (cs.includes(b[i].c)) add(i); break }
    case 'ice6': case 'walls': {
      const ices = b.map((cell, i) => ({ cell, i })).filter((x) => x.cell.ice > 0).map((x) => x.i)
      ices.slice(0, skill === 'walls' ? 6 + power * 2 : 4 + power * 2).forEach(add)
      ring(4, 3, 1)
      break
    }
    case 'rainbowCenter': ring(3, 3, 1); out.add(mid); break
    default: ring(3, 3, 1)
  }
  return [...out]
}
