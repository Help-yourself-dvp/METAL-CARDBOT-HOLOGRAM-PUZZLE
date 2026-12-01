import { CARDBOTS } from './roster'

export type Objective = 'ICE_REVEAL' | 'BOSS_DUEL' | 'CORE_DROP'

export interface LevelDef {
  n: number
  partner: string      // кардбот игрока
  boss: string         // дикий кардбот-соперник
  objective: Objective
  ice: number          // стартовых ледяных плиток (ICE_REVEAL)
  bossHp: number       // щит босса (BOSS_DUEL и урон всегда)
  cores: number        // ядер до победы (CORE_DROP)
  arena: string        // название арены
}

const order = CARDBOTS.map((b) => b.id)

const ARENAS = [
  'Неон-Сити', 'Ледяной каньон', 'Гоночная трасса', 'Стальной завод',
  'Фиолетовая туманность', 'Солнечный порт', 'Рыцарский холм', 'Вулкан Феникса',
  'Пиратская орбита', 'Розовая пустошь', 'Стрелковый полигон', 'Кузня легенд',
  'Драконье ущелье', 'Осиное гнездо', 'Вокзал Экспресс', 'Бирюзовая бухта',
]

const OBJECTIVES: Objective[] = ['ICE_REVEAL', 'BOSS_DUEL', 'CORE_DROP']

/** 16 уровней — по одному на каждого загруженного героя. */
export const LEVELS: LevelDef[] = order.map((partner, i) => {
  const boss = order[(i + 5) % order.length] === partner ? order[(i + 6) % order.length] : order[(i + 5) % order.length]
  const objective = OBJECTIVES[i % 3]
  const step = Math.floor(i / 3)
  return {
    n: i + 1,
    partner,
    boss,
    objective,
    ice: objective === 'ICE_REVEAL' ? 16 + step * 2 : 10 + step,
    bossHp: objective === 'BOSS_DUEL' ? 200 + step * 60 : 260 + step * 40,
    cores: objective === 'CORE_DROP' ? 3 + Math.min(2, step) : 3,
    arena: ARENAS[i],
  }
})

export const OBJECTIVE_TEXT: Record<Objective, { title: string; hint: string; emoji: string }> = {
  ICE_REVEAL: {
    title: 'Разбей энерго-пластины!',
    hint: 'Совпадай камнями над пластинами — и настоящий кардбот откроется!',
    emoji: '🧊',
  },
  BOSS_DUEL: {
    title: 'Сними щит босса!',
    hint: 'Каждое совпадение стреляет энергией в босса. Комбо бьют больнее!',
    emoji: '⚔️',
  },
  CORE_DROP: {
    title: 'Проведи МЕТАЛ-ядра вниз!',
    hint: 'Взрывай камни рядом с золотым ядром или доведи его до нижнего ряда!',
    emoji: '⚙️',
  },
}
