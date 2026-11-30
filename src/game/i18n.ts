export type Language = 'ru' | 'en';

export function detectBrowserLanguage(): Language {
  if (typeof navigator === 'undefined') return 'en';
  const raw = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  return raw.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

export interface TranslationBundle {
  header: {
    hi: string;
    shards: string;
    sector: string;
    menu: string;
    sound: string;
    muted: string;
    settings: string;
    pause: string;
    resume: string;
    hangar: string;
  };
  title: {
    subtitle: string;
    description: string;
    controlsTitle: string;
    ctrlMove: string;
    ctrlFire: string;
    ctrlPod: string;
    podsTitle: string;
    podCR: string;
    podBG: string;
    podS: string;
    startMission: string;
    startBoost: string;
    hangarBtn: string;
  };
  pause: {
    title: string;
    sector: string;
    resumeGame: string;
    settings: string;
    exitMenu: string;
  };
  gameOver: {
    title: string;
    score: string;
    hi: string;
    continueAd: string;
    restart: string;
    hangar: string;
    mainMenu: string;
  };
  sectorClear: {
    titlePrefix: string;
    titleSuffix: string;
    description: string;
    score: string;
    shardsInHangar: string;
    nextSector: string;
    mainMenu: string;
  };
  hangar: {
    title: string;
    dataShards: string;
    close: string;
    shipsTitle: string;
    palettesTitle: string;
    selected: string;
    select: string;
    active: string;
    apply: string;
    shardsUnit: string;
    watchAd: string;
    skins: Record<'lancer_01' | 'crimson_lance' | 'void_phantom' | 'gold_valkyrie', { name: string; desc: string }>;
    palettes: Record<'spectrum' | 'green_phosphor' | 'amber' | 'gameboy', { name: string; desc: string }>;
  };
  settings: {
    title: string;
    done: string;
    language: string;
    langRu: string;
    langEn: string;
    sfx: string;
    music: string;
    difficulty: string;
    diffNormal: string;
    diffEasy: string;
    autoFire: string;
    crt: string;
    touchUi: string;
    on: string;
    off: string;
    auto: string;
    exitMenu: string;
  };
  ad: {
    rewardedTitle: string;
    interstitialTitle: string;
    completingIn: string;
    cancel: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  ru: {
    header: {
      hi: 'Рекорд',
      shards: 'Осколки',
      sector: 'Сектор',
      menu: 'В меню',
      sound: 'Звук',
      muted: 'Без звука',
      settings: 'Настройки',
      pause: 'Пауза',
      resume: 'Продолжить',
      hangar: 'Ангар',
    },
    title: {
      subtitle: 'ZX Spectrum Tactical Shmup · Lancer-01 vs The Lattice',
      description:
        'Пилотируйте перехватчик Lancer-01 через сектор кремниевого роя «Решётка». Стыкуйте гексагональный модуль Mag-Core спереди, сзади или отправляйте его в автономный бой, а при удержании огня накапливайте пробивной рельсовый импульс Plasma Surge.',
      controlsTitle: 'Управление',
      ctrlMove: 'WASD / Стрелки — Манёвр (без инерции)',
      ctrlFire: 'Space / Z — Выстрел · Удержание = Surge',
      ctrlPod: 'X / K / Shift — Дрон Mag-Core (POD)',
      podsTitle: 'Капсулы Cargo-Pod',
      podCR: '[C] Mag-Core · [R] Cyan-Wave (3×24)',
      podBG: '[B] Ricochet (±45°) · [G] Helix (Поиск)',
      podS: '[S] Скорость (110 → 185 px/s)',
      startMission: 'Начать миссию',
      startBoost: 'Start Boost (Mag-Core Ур.2 + Speed)',
      hangarBtn: 'Hangar / Skins',
    },
    pause: {
      title: 'Пауза',
      sector: 'Сектор',
      resumeGame: 'Продолжить игру',
      settings: 'Настройки',
      exitMenu: 'Выйти в меню',
    },
    gameOver: {
      title: 'SHIP DESTROYED',
      score: 'SCORE',
      hi: 'HI',
      continueAd: '▶ CONTINUE + MAX POD (WATCH AD)',
      restart: 'RESTART SECTOR',
      hangar: 'HANGAR / SKINS',
      mainMenu: 'В ГЛАВНОЕ МЕНЮ',
    },
    sectorClear: {
      titlePrefix: 'SECTOR',
      titleSuffix: 'CLEARED',
      description:
        'Реакторный страж Core-Sentinel уничтожен (+10 000 очков). Перехватчик Lancer-01 готов к следующему сектору.',
      score: 'Счёт',
      shardsInHangar: 'Осколки в ангаре',
      nextSector: 'Следующий сектор',
      mainMenu: 'В меню',
    },
    hangar: {
      title: 'Hangar / Skins',
      dataShards: 'Осколки данных',
      close: 'Закрыть',
      shipsTitle: 'Модели корабля',
      palettesTitle: 'Палитры экрана',
      selected: 'Выбрано',
      select: 'Выбрать',
      active: 'Активна',
      apply: 'Применить',
      shardsUnit: 'осколков',
      watchAd: 'За рекламу',
      skins: {
        lancer_01: { name: 'Lancer-01', desc: 'Базовый перехватчик с раздвоенным носом' },
        crimson_lance: { name: 'Crimson Striker', desc: 'Стреловидное крыло, багровая плазма' },
        void_phantom: { name: 'Void Phantom', desc: 'Двухкилевой стелс-корпус для узких туннелей' },
        gold_valkyrie: { name: 'Aureate Interceptor', desc: 'Тяжёлый командирский корпус с золотым покрытием' },
      },
      palettes: {
        spectrum: { name: 'Classic ZX Spectrum', desc: 'Оригинальная 15-цветная палитра' },
        green_phosphor: { name: 'Green CRT', desc: 'Зелёный люминофорный монитор' },
        amber: { name: 'Amber Terminal', desc: 'Янтарный тактический дисплей' },
        gameboy: { name: 'GameBoy Mono', desc: 'Четырёхтональная матрица' },
      },
    },
    settings: {
      title: 'Настройки',
      done: 'Готово',
      language: 'Язык / Language',
      langRu: 'Русский',
      langEn: 'English',
      sfx: 'Звуковые эффекты (SFX)',
      music: 'Музыка (128 BPM Synth)',
      difficulty: 'Сложность',
      diffNormal: 'Стандарт (3♥)',
      diffEasy: 'Лёгкая (5♥)',
      autoFire: 'Автоогонь (6 выстр./с)',
      crt: 'ЭЛТ-строки (CRT Scanlines)',
      touchUi: 'Мобильный Touch-UI',
      on: 'Вкл',
      off: 'Выкл',
      auto: 'Авто',
      exitMenu: 'Выйти в главное меню',
    },
    ad: {
      rewardedTitle: 'Rewarded Video SDK',
      interstitialTitle: 'Interstitial Ad SDK',
      completingIn: 'Завершение через',
      cancel: 'Отменить просмотр',
    },
  },
  en: {
    header: {
      hi: 'HI',
      shards: 'Shards',
      sector: 'Sector',
      menu: 'Menu',
      sound: 'Sound',
      muted: 'Muted',
      settings: 'Settings',
      pause: 'Pause',
      resume: 'Resume',
      hangar: 'Hangar',
    },
    title: {
      subtitle: 'ZX Spectrum Tactical Shmup · Lancer-01 vs The Lattice',
      description:
        'Pilot the Lancer-01 interceptor through sectors seized by the silicon swarm known as The Lattice. Dock the hexagonal Mag-Core drone front, rear, or deploy it autonomously while holding Fire to charge the piercing Plasma Surge rail beam.',
      controlsTitle: 'Controls',
      ctrlMove: 'WASD / Arrows — Precision flight (zero inertia)',
      ctrlFire: 'Space / Z — Fire · Hold = Plasma Surge',
      ctrlPod: 'X / K / Shift — Mag-Core Drone (POD)',
      podsTitle: 'Cargo-Pod Upgrades',
      podCR: '[C] Mag-Core · [R] Cyan-Wave (3×24)',
      podBG: '[B] Ricochet (±45°) · [G] Helix (Homing)',
      podS: '[S] Speed Boost (110 → 185 px/s)',
      startMission: 'Start Mission',
      startBoost: 'Start Boost (Mag-Core Lv.2 + Speed)',
      hangarBtn: 'Hangar / Skins',
    },
    pause: {
      title: 'Paused',
      sector: 'Sector',
      resumeGame: 'Resume Game',
      settings: 'Settings',
      exitMenu: 'Return to Menu',
    },
    gameOver: {
      title: 'SHIP DESTROYED',
      score: 'SCORE',
      hi: 'HI',
      continueAd: '▶ CONTINUE + MAX POD (WATCH AD)',
      restart: 'RESTART SECTOR',
      hangar: 'HANGAR / SKINS',
      mainMenu: 'MAIN MENU',
    },
    sectorClear: {
      titlePrefix: 'SECTOR',
      titleSuffix: 'CLEARED',
      description:
        'Reactor guardian Core-Sentinel destroyed (+10,000 pts). Lancer-01 is cleared for deployment to the next sector.',
      score: 'Score',
      shardsInHangar: 'Hangar Shards',
      nextSector: 'Next Sector',
      mainMenu: 'Main Menu',
    },
    hangar: {
      title: 'Hangar / Skins',
      dataShards: 'Data Shards',
      close: 'Close',
      shipsTitle: 'Interceptor Frames',
      palettesTitle: 'Display Palettes',
      selected: 'Equipped',
      select: 'Equip',
      active: 'Active',
      apply: 'Apply',
      shardsUnit: 'shards',
      watchAd: 'Watch Ad',
      skins: {
        lancer_01: { name: 'Lancer-01', desc: 'Standard twin-prong tactical interceptor' },
        crimson_lance: { name: 'Crimson Striker', desc: 'Swept-wing assault hull, crimson plasma trim' },
        void_phantom: { name: 'Void Phantom', desc: 'Twin-keel stealth airframe built for tight tunnels' },
        gold_valkyrie: { name: 'Aureate Interceptor', desc: 'Heavy command frame with gold plating' },
      },
      palettes: {
        spectrum: { name: 'Classic ZX Spectrum', desc: 'Authentic 15-color attribute palette' },
        green_phosphor: { name: 'Green CRT', desc: 'Monochrome green phosphor monitor' },
        amber: { name: 'Amber Terminal', desc: 'Amber tactical display' },
        gameboy: { name: 'GameBoy Mono', desc: 'Four-tone handheld LCD matrix' },
      },
    },
    settings: {
      title: 'Settings',
      done: 'Done',
      language: 'Language / Язык',
      langRu: 'Русский',
      langEn: 'English',
      sfx: 'Sound Effects (SFX)',
      music: 'Music (128 BPM Synth)',
      difficulty: 'Difficulty',
      diffNormal: 'Normal (3♥)',
      diffEasy: 'Easy (5♥)',
      autoFire: 'Auto-Fire (6 shots/s)',
      crt: 'CRT Scanlines',
      touchUi: 'Touch Controls',
      on: 'On',
      off: 'Off',
      auto: 'Auto',
      exitMenu: 'Return to Main Menu',
    },
    ad: {
      rewardedTitle: 'Rewarded Video SDK',
      interstitialTitle: 'Interstitial Ad SDK',
      completingIn: 'Completing in',
      cancel: 'Cancel Ad',
    },
  },
};
