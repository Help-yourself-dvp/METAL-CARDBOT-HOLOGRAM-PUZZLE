/**
 * Ростер Metal Cardbot на русском.
 * mediaSlug ссылается на ассеты из public/media/manifest.json,
 * face — медальон из листа MC1.jpg (для героев без большого арта).
 */
export type SkillId =
  | 'cross3' | 'rows2' | 'ice6' | 'plusMoves' | 'shuffle3' | 'cols2'
  | 'diagonals' | 'crossBig' | 'twoColors' | 'bottom2' | 'random12'
  | 'rainbowCenter' | 'checker' | 'blades' | 'trainCross' | 'walls'

export interface Cardbot {
  id: string
  name: string
  title: string
  element: string
  color: string          // акцентный цвет интерфейса героя
  mediaSlug?: string     // slug в манифесте медиа
  face?: number          // номер медальона 1..18 из MC1.jpg
  stats: { power: number; speed: number; armor: number; combo: number }
  skill: SkillId
  skillName: string
  bio: string
}

export const CARDBOTS: Cardbot[] = [
  {
    id: 'blue_cop', name: 'Блю Коп', title: 'Страж порядка Неон-Сити', element: 'Вода',
    color: '#2f8bff', mediaSlug: 'bluecop',
    stats: { power: 7, speed: 8, armor: 6, combo: 7 }, skill: 'cross3', skillName: 'Полицейский захват',
    bio: 'Самый честный робот города. Ловит нарушителей сеткой из энерголучей 3×3!',
  },
  {
    id: 'red_blitz', name: 'Ред Блиц', title: 'Молния гоночной трассы', element: 'Огонь',
    color: '#ff4b3d', mediaSlug: 'redblitz',
    stats: { power: 8, speed: 9, armor: 5, combo: 6 }, skill: 'rows2', skillName: 'Двойной обгон',
    bio: 'Разгоняется до тысячи за секунду и сносит два ряда плиток разом!',
  },
  {
    id: 'mega_trucker', name: 'Мега Тракер', title: 'Грузовик-силач', element: 'Земля',
    color: '#ff8a3d', face: 4,
    stats: { power: 9, speed: 4, armor: 9, combo: 5 }, skill: 'ice6', skillName: 'Ледокол',
    bio: 'Кузов-трансформер ломает лёд как семечки. Шесть плиток разом!',
  },
  {
    id: 'mega_ambler', name: 'Мега Амблер', title: 'Шагоход-великан', element: 'Земля',
    color: '#ff5d5d', mediaSlug: 'ambler',
    stats: { power: 8, speed: 5, armor: 8, combo: 6 }, skill: 'plusMoves', skillName: 'Второе дыхание',
    bio: 'Шагает через горы и дарит команде +5 ходов в трудную минуту.',
  },
  {
    id: 'shadow_x', name: 'Шедоу Икс', title: 'Фиолетовый призрак', element: 'Тьма',
    color: '#a44bff', mediaSlug: 'shadowx',
    stats: { power: 7, speed: 9, armor: 4, combo: 9 }, skill: 'shuffle3', skillName: 'Теневой миx',
    bio: 'Перемешивает поле и прячет три сюрприза-спецкамня в тенях.',
  },
  {
    id: 'dexter', name: 'Декстер', title: 'Жёлтый инженер', element: 'Молния',
    color: '#ffd23d', mediaSlug: 'dexter',
    stats: { power: 6, speed: 7, armor: 6, combo: 8 }, skill: 'cols2', skillName: 'Турбо-колонны',
    bio: 'Чинит всё на свете. Две колонки разбирает одним щелчком ключа!',
  },
  {
    id: 'wild_guardy', name: 'Уайлд Гарди', title: 'Рыцарь дикого поля', element: 'Свет',
    color: '#ffe066', mediaSlug: 'guardy',
    stats: { power: 8, speed: 6, armor: 9, combo: 6 }, skill: 'diagonals', skillName: 'Крестовой меч',
    bio: 'Древний меч-клинок бьёт по обеим диагоналям сразу. Дзынь!',
  },
  {
    id: 'phoenix_fire', name: 'Феникс Файр', title: 'Пламенная птица', element: 'Огонь',
    color: '#ff7a1a', mediaSlug: 'phoenix',
    stats: { power: 9, speed: 8, armor: 5, combo: 8 }, skill: 'crossBig', skillName: 'Крылья пламени',
    bio: 'Возрождается из искр и испепеляет огромный крест плиток.',
  },
  {
    id: 'black_hook', name: 'Блэк Хук', title: 'Пират тёмных орбит', element: 'Тьма',
    color: '#8f9bff', face: 8,
    stats: { power: 7, speed: 7, armor: 6, combo: 7 }, skill: 'twoColors', skillName: 'Крюк-коса',
    bio: 'Собирает дань: все синие и красные камни летят в его трюм!',
  },
  {
    id: 'buffalo_crush', name: 'Баффало Краш', title: 'Розовый таран', element: 'Земля',
    color: '#ff4bd8', mediaSlug: 'buffalo',
    stats: { power: 10, speed: 5, armor: 8, combo: 5 }, skill: 'bottom2', skillName: 'Рога-таран',
    bio: 'Бьёт рогами снизу — два нижних ряда разлетаются в щепки!',
  },
  {
    id: 'buster_gallon', name: 'Бастер Галлон', title: 'Меткий стрелок', element: 'Молния',
    color: '#7cf5ff', face: 12,
    stats: { power: 8, speed: 8, armor: 5, combo: 7 }, skill: 'random12', skillName: 'Дюжина выстрелов',
    bio: 'Двенадцать метких залпов по случайным плиткам. Бах-бах-бах!',
  },
  {
    id: 'heavy_iron', name: 'Хэви Айрон', title: 'Тяжёлая легенда', element: 'Металл',
    color: '#ff3d3d', mediaSlug: 'heavyiron',
    stats: { power: 10, speed: 4, armor: 10, combo: 6 }, skill: 'rainbowCenter', skillName: 'Ядро легенды',
    bio: 'Легенда арены! Создаёт радужный камень в центре и крушит всё вокруг.',
  },
  {
    id: 'blayon', name: 'Блейон', title: 'Красный дракон битв', element: 'Огонь',
    color: '#ff2e63', mediaSlug: 'blayon',
    stats: { power: 9, speed: 7, armor: 7, combo: 7 }, skill: 'checker', skillName: 'Драконья шахматка',
    bio: 'Дышит огнём в шахматном порядке — плиткам не спрятаться!',
  },
  {
    id: 'phantom_hornet', name: 'Фантом Хорнет', title: 'Шершень-фантом', element: 'Ветер',
    color: '#b06bff', mediaSlug: 'hornet',
    stats: { power: 7, speed: 10, armor: 4, combo: 9 }, skill: 'blades', skillName: 'Клинки-крылья',
    bio: 'Режет поле крыльями-клинками по диагонали X. Вжух!',
  },
  {
    id: 'blastrain', name: 'Бласттрейн', title: 'Экспресс-взрыв', element: 'Молния',
    color: '#ffb020', mediaSlug: 'blastrain',
    stats: { power: 8, speed: 8, armor: 7, combo: 6 }, skill: 'trainCross', skillName: 'Рельсы-взрыв',
    bio: 'Мчится сквозь поле: ряд и колонка вспыхивают как рельсы!',
  },
  {
    id: 'muscle_hide', name: 'Маслхайд', title: 'Бирюзовый богатырь', element: 'Вода',
    color: '#19e3c2', mediaSlug: 'muscle',
    stats: { power: 9, speed: 6, armor: 9, combo: 5 }, skill: 'walls', skillName: 'Стальной корпус',
    bio: 'Крепче брони нет ничего: ломает 8 ледяных плиток плечом!',
  },
]

export const botById = (id: string): Cardbot => CARDBOTS.find((b) => b.id === id) ?? CARDBOTS[0]

export type Difficulty = 'EASY' | 'HERO' | 'MASTER'

export const DIFFICULTIES: Record<Difficulty, {
  label: string; emoji: string; desc: string; color: string;
  moves: number | null; timer: number | null; hintSec: number | null; rewardMul: number
}> = {
  EASY: {
    label: 'Лёгкий', emoji: '🟢', color: '#52ff7a',
    desc: 'Бесконечные ходы и авто-подсказка каждые 4 секунды. Учись и играй!',
    moves: null, timer: null, hintSec: 4, rewardMul: 1,
  },
  HERO: {
    label: 'Герой', emoji: '🟡', color: '#ffd23d',
    desc: '25 ходов на уровень. Для настоящих охотников за картами!',
    moves: 25, timer: null, hintSec: 9, rewardMul: 1.5,
  },
  MASTER: {
    label: 'Мастер', emoji: '🔴', color: '#ff4b3d',
    desc: '20 ходов И таймер 90 секунд. Только для чемпионов арены!',
    moves: 20, timer: 90, hintSec: 14, rewardMul: 2,
  },
}
