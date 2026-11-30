import { Language, detectBrowserLanguage } from './i18n';

export type RewardType = 'CONTINUE' | 'START_BOOST' | 'UNLOCK_SKIN';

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

export interface AdOverlayRequest {
  kind: 'interstitial' | 'rewarded';
  title: string;
  subtitle: string;
  rewardType?: RewardType;
  durationMs: number;
  onComplete: (success: boolean) => void;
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

let lastInterstitialTime = 0;
const INTERSTITIAL_COOLDOWN_MS = 120_000; // 120 seconds cooldown

let adOverlayHandler: ((req: AdOverlayRequest) => void) | null = null;

export function registerAdOverlayHandler(handler: ((req: AdOverlayRequest) => void) | null): void {
  adOverlayHandler = handler;
}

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
 * Isolated monetization facade per VOID LANCE GDD v2.0 (Section 7).
 * Includes 1.5s Simulated Ad overlay in dev/standalone mode.
 */
export const MonetizationSDK = {
  onGameStart: (): void => {
    // Session analytics hook
  },

  onMenuStartBoost: (onSuccessCallback: () => void, onFailCallback?: () => void): void => {
    const isRu = loadSettings().language === 'ru';
    if (adOverlayHandler) {
      adOverlayHandler({
        kind: 'rewarded',
        title: 'Simulated Ad · Start Boost',
        subtitle: isRu ? 'Награда: старт с Mag-Core Ур.2 и Speed +1' : 'Reward: Start with Mag-Core Lv.2 & Speed +1',
        rewardType: 'START_BOOST',
        durationMs: 1500,
        onComplete: (ok) => (ok ? onSuccessCallback() : onFailCallback?.()),
      });
    } else {
      onSuccessCallback();
    }
  },

  onReviveContinue: (onSuccessCallback: () => void, onFailCallback?: () => void): void => {
    const isRu = loadSettings().language === 'ru';
    if (adOverlayHandler) {
      adOverlayHandler({
        kind: 'rewarded',
        title: 'Simulated Ad · Continue + Max Pod',
        subtitle: isRu
          ? 'Награда: возрождение на последнем чекпоинте, 3 жизни, Mag-Core'
          : 'Reward: Respawn at last checkpoint, 3 lives & Mag-Core',
        rewardType: 'CONTINUE',
        durationMs: 1500,
        onComplete: (ok) => (ok ? onSuccessCallback() : onFailCallback?.()),
      });
    } else {
      onSuccessCallback();
    }
  },

  onUnlockSkin: (id: string, onSuccessCallback?: () => void, onFailCallback?: () => void): void => {
    const isRu = loadSettings().language === 'ru';
    if (adOverlayHandler) {
      adOverlayHandler({
        kind: 'rewarded',
        title: 'Simulated Ad · Hangar Unlock',
        subtitle: isRu ? `Разблокировка облика или палитры (${id})` : `Unlock ship frame or palette (${id})`,
        rewardType: 'UNLOCK_SKIN',
        durationMs: 1500,
        onComplete: (ok) => {
          if (ok) {
            applyUnlockToStorage(id);
            onSuccessCallback?.();
          } else {
            onFailCallback?.();
          }
        },
      });
    } else {
      applyUnlockToStorage(id);
      onSuccessCallback?.();
    }
  },

  onLevelComplete: (levelIndex = 1, score = 0, onAfterAd?: () => void): void => {
    const isRu = loadSettings().language === 'ru';
    if (adOverlayHandler) {
      adOverlayHandler({
        kind: 'interstitial',
        title: `Simulated Ad · Sector ${String(levelIndex).padStart(2, '0')} Clear`,
        subtitle: isRu
          ? `Счёт: ${score.toLocaleString('ru-RU')} · Межсекторная пауза`
          : `Score: ${score.toLocaleString('en-US')} · Inter-sector break`,
        durationMs: 1500,
        onComplete: () => onAfterAd?.(),
      });
    } else {
      onAfterAd?.();
    }
  },

  onGameOverRestart: (score = 0, onAfterAd?: () => void): void => {
    const now = Date.now();
    if (now - lastInterstitialTime < INTERSTITIAL_COOLDOWN_MS) {
      onAfterAd?.();
      return;
    }
    lastInterstitialTime = now;
    const isRu = loadSettings().language === 'ru';

    if (adOverlayHandler) {
      adOverlayHandler({
        kind: 'interstitial',
        title: 'Simulated Ad · Restart Sector',
        subtitle: isRu
          ? `Итоговый счёт: ${score.toLocaleString('ru-RU')} · Кулдаун 120 сек`
          : `Final score: ${score.toLocaleString('en-US')} · 120s cooldown`,
        durationMs: 1500,
        onComplete: () => onAfterAd?.(),
      });
    } else {
      onAfterAd?.();
    }
  },
};
