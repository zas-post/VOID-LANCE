import { Language, detectBrowserLanguage } from './i18n';

export type PaletteId = 'spectrum' | 'green_phosphor' | 'amber' | 'gameboy';
export type SkinId = 'lancer_01' | 'crimson_lance' | 'void_phantom' | 'gold_valkyrie';

export interface GameSettings {
  language: Language;
  muted: boolean;
  musicEnabled: boolean;
  crtScanlines: boolean;
  autoFire: boolean;
  touchControls: 'auto' | 'on' | 'off';
  difficulty: 'normal' | 'easy';
}

export interface UnlockState {
  skins: SkinId[];
  palettes: PaletteId[];
  selectedSkin: SkinId;
  selectedPalette: PaletteId;
  dataShards: number;
}

const STORAGE_KEYS = {
  HI_SCORE: 'voidLance_hiScore',
  UNLOCKED: 'voidLance_unlockedSkins',
  SETTINGS: 'voidLance_settings',
} as const;

const DEFAULT_SETTINGS: GameSettings = {
  language: detectBrowserLanguage(),
  muted: false,
  musicEnabled: true,
  crtScanlines: true,
  autoFire: false,
  touchControls: 'auto',
  difficulty: 'normal',
};

const DEFAULT_UNLOCKS: UnlockState = {
  skins: ['lancer_01'],
  palettes: ['spectrum'],
  selectedSkin: 'lancer_01',
  selectedPalette: 'spectrum',
  dataShards: 0,
};

export function loadHiScore(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HI_SCORE);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveHiScore(score: number): number {
  const current = loadHiScore();
  const next = Math.max(current, Math.floor(score));
  try {
    localStorage.setItem(STORAGE_KEYS.HI_SCORE, String(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS, language: detectBrowserLanguage() };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      language:
        parsed.language === 'ru' || parsed.language === 'en' ? parsed.language : detectBrowserLanguage(),
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
      crtScanlines: typeof parsed.crtScanlines === 'boolean' ? parsed.crtScanlines : DEFAULT_SETTINGS.crtScanlines,
      autoFire: typeof parsed.autoFire === 'boolean' ? parsed.autoFire : DEFAULT_SETTINGS.autoFire,
      touchControls:
        parsed.touchControls === 'on' || parsed.touchControls === 'off' || parsed.touchControls === 'auto'
          ? parsed.touchControls
          : DEFAULT_SETTINGS.touchControls,
      difficulty: parsed.difficulty === 'easy' ? 'easy' : 'normal',
    };
  } catch {
    return { ...DEFAULT_SETTINGS, language: detectBrowserLanguage() };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadUnlockState(): UnlockState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.UNLOCKED);
    if (!raw) return { ...DEFAULT_UNLOCKS, skins: [...DEFAULT_UNLOCKS.skins], palettes: [...DEFAULT_UNLOCKS.palettes] };
    const parsed = JSON.parse(raw) as Partial<UnlockState>;
    const skins: SkinId[] =
      Array.isArray(parsed.skins) && parsed.skins.length > 0 ? (parsed.skins as SkinId[]) : ['lancer_01'];
    const palettes: PaletteId[] =
      Array.isArray(parsed.palettes) && parsed.palettes.length > 0 ? (parsed.palettes as PaletteId[]) : ['spectrum'];
    const normalizedSkins: SkinId[] = skins.includes('lancer_01') ? skins : ['lancer_01', ...skins];
    const normalizedPalettes: PaletteId[] = palettes.includes('spectrum') ? palettes : ['spectrum', ...palettes];
    return {
      skins: normalizedSkins,
      palettes: normalizedPalettes,
      selectedSkin: parsed.selectedSkin && skins.includes(parsed.selectedSkin) ? parsed.selectedSkin : 'lancer_01',
      selectedPalette:
        parsed.selectedPalette && palettes.includes(parsed.selectedPalette) ? parsed.selectedPalette : 'spectrum',
      dataShards: typeof parsed.dataShards === 'number' && parsed.dataShards >= 0 ? Math.floor(parsed.dataShards) : 0,
    };
  } catch {
    return { ...DEFAULT_UNLOCKS, skins: ['lancer_01'], palettes: ['spectrum'] };
  }
}

export function saveUnlockState(state: UnlockState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.UNLOCKED, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function applyUnlockToStorage(id: string): void {
  const current = loadUnlockState();
  if (
    (id === 'lancer_01' || id === 'crimson_lance' || id === 'void_phantom' || id === 'gold_valkyrie') &&
    !current.skins.includes(id)
  ) {
    current.skins.push(id);
    current.selectedSkin = id;
    saveUnlockState(current);
  } else if (
    (id === 'spectrum' || id === 'green_phosphor' || id === 'amber' || id === 'gameboy') &&
    !current.palettes.includes(id)
  ) {
    current.palettes.push(id);
    current.selectedPalette = id;
    saveUnlockState(current);
  }
}

/**
 * Isolated platform hook facade for web portals (itch.io / Poki / CrazyGames).
 * Executes cleanly without simulated placeholder popups in production builds.
 */
export const MonetizationSDK = {
  onGameStart: (): void => {},

  onMenuStartBoost: (onSuccessCallback: () => void): void => {
    onSuccessCallback();
  },

  onReviveContinue: (onSuccessCallback: () => void): void => {
    onSuccessCallback();
  },

  onUnlockSkin: (id: string, onSuccessCallback?: () => void): void => {
    applyUnlockToStorage(id);
    onSuccessCallback?.();
  },

  onLevelComplete: (_levelIndex = 1, _score = 0, onAfterAd?: () => void): void => {
    onAfterAd?.();
  },

  onGameOverRestart: (_score = 0, onAfterAd?: () => void): void => {
    onAfterAd?.();
  },
};
