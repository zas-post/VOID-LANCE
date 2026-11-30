import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Home,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { TRANSLATIONS } from './game/i18n';
import {
  AdOverlayRequest,
  GameSettings,
  MonetizationSDK,
  PaletteId,
  SkinId,
  UnlockState,
  loadHiScore,
  loadSettings,
  loadUnlockState,
  registerAdOverlayHandler,
  saveSettings,
  saveUnlockState,
} from './game/monetization';
import { EngineSnapshot, VIRTUAL_HEIGHT, VIRTUAL_WIDTH, VoidLanceEngine } from './game/voidLanceEngine';

interface SkinMeta {
  id: SkinId;
  cost: number;
  colors: [string, string, string];
}

interface PaletteMeta {
  id: PaletteId;
  cost: number;
  swatches: [string, string, string, string];
}

const SKINS: SkinMeta[] = [
  { id: 'lancer_01', cost: 0, colors: ['#FFFFFF', '#00FFFF', '#0000FF'] },
  { id: 'crimson_lance', cost: 20, colors: ['#FF0000', '#FFFF00', '#FFFFFF'] },
  { id: 'void_phantom', cost: 35, colors: ['#FF00FF', '#00FFFF', '#FFFFFF'] },
  { id: 'gold_valkyrie', cost: 50, colors: ['#FFFF00', '#FFFFFF', '#FF0000'] },
];

const PALETTES: PaletteMeta[] = [
  { id: 'spectrum', cost: 0, swatches: ['#000000', '#00FFFF', '#FF00FF', '#FFFF00'] },
  { id: 'green_phosphor', cost: 15, swatches: ['#020D04', '#19752B', '#4AF06E', '#A8FFB8'] },
  { id: 'amber', cost: 25, swatches: ['#0E0600', '#8F4800', '#FF9D0A', '#FFE082'] },
  { id: 'gameboy', cost: 30, swatches: ['#0F380F', '#306230', '#8BAC0F', '#9BBC0F'] },
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<VoidLanceEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [unlocks, setUnlocks] = useState<UnlockState>(() => loadUnlockState());
  const [snap, setSnap] = useState<EngineSnapshot>(() => ({
    phase: 'TITLE',
    score: 0,
    hiScore: loadHiScore(),
    lives: 3,
    sector: 1,
    shardsEarned: 0,
    revivesUsed: 0,
    checkpointScrollX: 0,
    bossHpRatio: 0,
    bossActive: false,
    coreState: 'NONE',
    coreLevel: 1,
    weapon: 'NORMAL',
    speedStage: 0,
    overdriveActive: false,
    surgeRatio: 0,
  }));

  const [showHangar, setShowHangar] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [adOverlay, setAdOverlay] = useState<AdOverlayRequest | null>(null);
  const [adRemainingMs, setAdRemainingMs] = useState(0);

  // Touch detection & Virtual Thumbstick state
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const stickPointerId = useRef<number | null>(null);
  const [stickOrigin, setStickOrigin] = useState<{ x: number; y: number } | null>(null);
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const firePointerId = useRef<number | null>(null);
  const [touchFireVisual, setTouchFireVisual] = useState(false);

  useEffect(() => {
    const touchCapable = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouchDevice(touchCapable);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new VoidLanceEngine(canvas, settings, (nextSnap) => {
      setSnap(nextSnap);
      if (nextSnap.phase === 'GAME_OVER' || nextSnap.phase === 'SECTOR_CLEAR') {
        setUnlocks(loadUnlockState());
      }
    });
    engineRef.current = engine;
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const t = TRANSLATIONS[settings.language];

  useEffect(() => {
    saveSettings(settings);
    document.documentElement.lang = settings.language;
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (snap.phase !== 'PLAYING') {
      stickPointerId.current = null;
      setStickOrigin(null);
      setStickOffset({ x: 0, y: 0 });
      firePointerId.current = null;
      setTouchFireVisual(false);
      engineRef.current?.setTouchMove(0, 0);
      engineRef.current?.setTouchFire(false);
    }
  }, [snap.phase]);

  useEffect(() => {
    engineRef.current?.applyCosmetics(unlocks.selectedSkin, unlocks.selectedPalette);
  }, [unlocks.selectedSkin, unlocks.selectedPalette]);

  useEffect(() => {
    registerAdOverlayHandler((req) => {
      setAdOverlay(req);
      setAdRemainingMs(req.durationMs);
    });
    return () => registerAdOverlayHandler(null);
  }, []);

  useEffect(() => {
    if (!adOverlay) return;
    const interval = window.setInterval(() => {
      setAdRemainingMs((prev) => {
        const next = prev - 100;
        if (next <= 0) {
          clearInterval(interval);
          const done = adOverlay.onComplete;
          setAdOverlay(null);
          done(true);
          return 0;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [adOverlay]);

  const showTouchUI = useMemo(() => {
    if (snap.phase !== 'PLAYING') return false;
    if (settings.touchControls === 'on') return true;
    if (settings.touchControls === 'off') return false;
    return isTouchDevice;
  }, [snap.phase, settings.touchControls, isTouchDevice]);

  // Handlers
  const handleStartNormal = useCallback(() => {
    setShowHangar(false);
    setShowSettings(false);
    engineRef.current?.audio.playSelect();
    engineRef.current?.startNewGame(false);
  }, []);

  const handleStartOverdrive = useCallback(() => {
    engineRef.current?.audio.playSelect();
    MonetizationSDK.onMenuStartBoost(() => {
      setShowHangar(false);
      setShowSettings(false);
      engineRef.current?.startNewGame(true);
    });
  }, []);

  const handleRestartFromGameOver = useCallback(() => {
    engineRef.current?.audio.playSelect();
    MonetizationSDK.onGameOverRestart(snap.score, () => {
      setShowHangar(false);
      setShowSettings(false);
      engineRef.current?.startNewGame(false);
    });
  }, [snap.score]);

  const handleWatchRevive = useCallback(() => {
    engineRef.current?.audio.playSelect();
    MonetizationSDK.onReviveContinue(() => {
      engineRef.current?.acceptRevive();
    });
  }, []);

  const handleUnlockOrSelectSkin = (skin: SkinMeta) => {
    engineRef.current?.audio.playSelect();
    const current = loadUnlockState();
    if (current.skins.includes(skin.id)) {
      current.selectedSkin = skin.id;
      saveUnlockState(current);
      setUnlocks({ ...current });
      return;
    }
    if (current.dataShards >= skin.cost) {
      current.dataShards -= skin.cost;
      current.skins.push(skin.id);
      current.selectedSkin = skin.id;
      saveUnlockState(current);
      setUnlocks({ ...current });
      engineRef.current?.audio.playPowerup();
    }
  };

  const handleUnlockSkinViaAd = (id: string) => {
    engineRef.current?.audio.playSelect();
    MonetizationSDK.onUnlockSkin(id, () => {
      setUnlocks(loadUnlockState());
      engineRef.current?.audio.playPowerup();
    });
  };

  const handleUnlockOrSelectPalette = (pal: PaletteMeta) => {
    engineRef.current?.audio.playSelect();
    const current = loadUnlockState();
    if (current.palettes.includes(pal.id)) {
      current.selectedPalette = pal.id;
      saveUnlockState(current);
      setUnlocks({ ...current });
      return;
    }
    if (current.dataShards >= pal.cost) {
      current.dataShards -= pal.cost;
      current.palettes.push(pal.id);
      current.selectedPalette = pal.id;
      saveUnlockState(current);
      setUnlocks({ ...current });
      engineRef.current?.audio.playPowerup();
    }
  };

  // Virtual Thumbstick Pointer Events (Left Zone)
  const onLeftZonePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    stickPointerId.current = e.pointerId;
    setStickOrigin({ x: e.clientX, y: e.clientY });
    setStickOffset({ x: 0, y: 0 });
    engineRef.current?.setTouchMove(0, 0);
  };

  const onLeftZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId || !stickOrigin) return;
    const maxRadius = 42;
    const rawX = e.clientX - stickOrigin.x;
    const rawY = e.clientY - stickOrigin.y;
    const dist = Math.hypot(rawX, rawY);
    const clampedDist = Math.min(maxRadius, dist);
    const angle = Math.atan2(rawY, rawX);
    const ox = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const oy = dist > 0 ? Math.sin(angle) * clampedDist : 0;
    setStickOffset({ x: ox, y: oy });

    const normX = dist > 6 ? ox / maxRadius : 0;
    const normY = dist > 6 ? oy / maxRadius : 0;
    engineRef.current?.setTouchMove(normX, normY);
  };

  const onLeftZonePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    stickPointerId.current = null;
    setStickOrigin(null);
    setStickOffset({ x: 0, y: 0 });
    engineRef.current?.setTouchMove(0, 0);
  };

  const onFirePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    firePointerId.current = e.pointerId;
    setTouchFireVisual(true);
    engineRef.current?.setTouchFire(true);
  };

  const onFirePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (firePointerId.current !== e.pointerId) return;
    firePointerId.current = null;
    setTouchFireVisual(false);
    engineRef.current?.setTouchFire(false);
  };

  const onPodTouch = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    engineRef.current?.triggerTouchPod();
  };

  return (
    <div className="relative flex flex-col w-screen h-screen bg-[#050507] text-zinc-100 overflow-hidden select-none">
      {/* Minimal 3-Zone Top Bar */}
      <header className="shrink-0 flex items-center justify-between gap-8 px-4 sm:px-6 h-12 border-b border-zinc-800/90 bg-[#09090D]">
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-pixel text-base sm:text-lg tracking-wider text-cyan-400 whitespace-nowrap shrink-0">
            VOID LANCE
          </span>
        </div>

        <div className="hidden md:flex items-center gap-3 text-xs text-zinc-400 font-mono-tabular whitespace-nowrap shrink-0">
          <span>
            {t.header.hi} {String(snap.hiScore).padStart(6, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.header.shards}: {unlocks.dataShards}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.header.sector} {String(snap.sector).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              engineRef.current?.audio.playSelect();
              setSettings((s) => ({ ...s, language: s.language === 'ru' ? 'en' : 'ru' }));
            }}
            aria-label="Language"
            className="px-2.5 py-1.5 min-h-[36px] text-xs font-mono-tabular font-semibold text-zinc-200 bg-zinc-900 border border-zinc-700 hover:border-zinc-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {settings.language.toUpperCase()}
          </button>

          {snap.phase !== 'TITLE' && (
            <button
              type="button"
              onClick={() => {
                engineRef.current?.audio.playSelect();
                setShowSettings(false);
                setShowHangar(false);
                engineRef.current?.returnToTitle();
              }}
              aria-label={t.header.menu}
              className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-zinc-200 bg-zinc-900 border border-zinc-700 hover:border-zinc-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{t.header.menu}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
            aria-label={settings.muted ? t.header.sound : t.header.muted}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-zinc-200 bg-zinc-900 border border-zinc-700 hover:border-zinc-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{settings.muted ? t.header.muted : t.header.sound}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              engineRef.current?.audio.playSelect();
              setShowSettings((v) => !v);
              setShowHangar(false);
            }}
            aria-label={t.header.settings}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-zinc-200 bg-zinc-900 border border-zinc-700 hover:border-zinc-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.header.settings}</span>
          </button>

          {snap.phase === 'PLAYING' || snap.phase === 'PAUSED' ? (
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-black bg-cyan-400 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {snap.phase === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{snap.phase === 'PAUSED' ? t.header.resume : t.header.pause}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                engineRef.current?.audio.playSelect();
                setShowHangar((v) => !v);
                setShowSettings(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-black bg-cyan-400 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{t.header.hangar}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Viewport Stage */}
      <main className="relative flex-1 flex items-center justify-center p-2 sm:p-4 overflow-hidden">
        <div
          className="relative w-full h-full max-w-[1280px] flex items-center justify-center"
          style={{ maxHeight: 'calc(100vh - 3.5rem)' }}
        >
          {/* 16:9 Pixelated Arcade Frame */}
          <div className="relative w-full aspect-video max-h-full max-w-full bg-black border-2 border-zinc-800 shadow-2xl overflow-hidden flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={VIRTUAL_WIDTH}
              height={VIRTUAL_HEIGHT}
              className="pixel-canvas w-full h-full object-contain block"
            />

            {settings.crtScanlines && (
              <div className="pointer-events-none absolute inset-0 crt-scanlines crt-vignette" />
            )}

            {/* ==================== TITLE MENU ==================== */}
            {snap.phase === 'TITLE' && !showHangar && !showSettings && (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
                <div className="w-full max-w-2xl bg-[#0B0B10] border border-zinc-700 p-5 sm:p-7 flex flex-col gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-zinc-800 pb-4">
                    <div>
                      <p className="text-xs text-zinc-400 mb-1">{t.title.subtitle}</p>
                      <h1 className="font-pixel text-2xl sm:text-4xl text-cyan-400 tracking-wide">VOID LANCE</h1>
                    </div>
                    <div className="text-left sm:text-right font-mono-tabular text-xs text-zinc-300">
                      <div>HI: {String(snap.hiScore).padStart(6, '0')}</div>
                      <div className="text-amber-400">
                        {t.header.shards}: {unlocks.dataShards}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{t.title.description}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-y border-zinc-800 py-3.5">
                    <div className="space-y-1.5">
                      <div className="font-semibold text-zinc-100">{t.title.controlsTitle}</div>
                      <div className="text-zinc-400 font-mono-tabular">{t.title.ctrlMove}</div>
                      <div className="text-zinc-400 font-mono-tabular">{t.title.ctrlFire}</div>
                      <div className="text-zinc-400 font-mono-tabular">{t.title.ctrlPod}</div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-semibold text-zinc-100">{t.title.podsTitle}</div>
                      <div className="text-zinc-400">{t.title.podCR}</div>
                      <div className="text-zinc-400">{t.title.podBG}</div>
                      <div className="text-zinc-400">{t.title.podS}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleStartNormal}
                      className="px-5 py-2.5 min-h-[44px] bg-cyan-400 hover:bg-cyan-300 text-black font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t.title.startMission}
                    </button>

                    <button
                      type="button"
                      onClick={handleStartOverdrive}
                      className="flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-amber-400 hover:bg-amber-300 text-black font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{t.title.startBoost}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.audio.playSelect();
                        setShowHangar(true);
                      }}
                      className="px-4 py-2.5 min-h-[44px] bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t.title.hangarBtn}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== PAUSE MODAL ==================== */}
            {snap.phase === 'PAUSED' && !showSettings && (
              <div className="absolute inset-0 bg-black/75 flex items-center justify-center p-4">
                <div className="w-full max-w-sm bg-[#0B0B10] border border-zinc-700 p-6 flex flex-col gap-4">
                  <h2 className="font-pixel text-xl text-cyan-400">{t.pause.title}</h2>
                  <div className="text-xs text-zinc-400 font-mono-tabular">
                    {t.pause.sector} {String(snap.sector).padStart(2, '0')} · 1UP {String(snap.score).padStart(6, '0')}
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.togglePause()}
                      className="w-full py-2.5 min-h-[44px] bg-cyan-400 hover:bg-cyan-300 text-black font-semibold text-sm cursor-pointer"
                    >
                      {t.pause.resumeGame}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSettings(true)}
                      className="w-full py-2.5 min-h-[44px] bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 text-sm cursor-pointer"
                    >
                      {t.pause.settings}
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.returnToTitle()}
                      className="w-full py-2.5 min-h-[44px] bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 text-sm cursor-pointer"
                    >
                      {t.pause.exitMenu}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== GAME OVER (GDD v2.0 Section 5.3) ==================== */}
            {snap.phase === 'GAME_OVER' && !showHangar && !showSettings && (
              <div className="absolute inset-0 bg-black/85 flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-[#0B0B10] border border-red-500/70 p-6 flex flex-col gap-4 text-center">
                  <h2 className="font-pixel text-2xl text-red-400 tracking-wide">{t.gameOver.title}</h2>
                  <div className="font-mono-tabular text-base text-white">
                    {t.gameOver.score}: {String(snap.score).padStart(6, '0')}
                    <span className="text-zinc-500 mx-2">·</span>
                    <span className="text-amber-400">
                      {t.gameOver.hi}: {String(snap.hiScore).padStart(6, '0')}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2.5 pt-1">
                    {snap.revivesUsed < 2 && (
                      <button
                        type="button"
                        onClick={handleWatchRevive}
                        className="w-full px-4 py-3 min-h-[46px] bg-amber-400 hover:bg-amber-300 text-black font-pixel text-xs sm:text-sm tracking-wide animate-pulse cursor-pointer"
                      >
                        {t.gameOver.continueAd}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleRestartFromGameOver}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-cyan-400 hover:bg-cyan-300 text-black font-semibold text-sm cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>{t.gameOver.restart}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.audio.playSelect();
                        setShowHangar(true);
                      }}
                      className="w-full px-4 py-2.5 min-h-[44px] bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-sm font-medium cursor-pointer"
                    >
                      {t.gameOver.hangar}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.audio.playSelect();
                        engineRef.current?.returnToTitle();
                      }}
                      className="w-full px-4 py-2.5 min-h-[44px] bg-zinc-950 hover:bg-zinc-900 text-zinc-300 border border-zinc-800 text-sm font-medium cursor-pointer"
                    >
                      {t.gameOver.mainMenu}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== SECTOR CLEAR ==================== */}
            {snap.phase === 'SECTOR_CLEAR' && !showHangar && (
              <div className="absolute inset-0 bg-black/85 flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-[#0B0B10] border border-cyan-400/70 p-6 flex flex-col gap-4">
                  <h2 className="font-pixel text-xl text-cyan-400">
                    {t.sectorClear.titlePrefix} {String(snap.sector).padStart(2, '0')} {t.sectorClear.titleSuffix}
                  </h2>
                  <p className="text-sm text-zinc-300">{t.sectorClear.description}</p>
                  <div className="grid grid-cols-2 gap-3 text-xs font-mono-tabular border-y border-zinc-800 py-3">
                    <div>
                      <div className="text-zinc-400">{t.sectorClear.score}</div>
                      <div className="text-base text-white font-semibold">{String(snap.score).padStart(6, '0')}</div>
                    </div>
                    <div>
                      <div className="text-zinc-400">{t.sectorClear.shardsInHangar}</div>
                      <div className="text-base text-amber-400 font-semibold">{unlocks.dataShards}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.startNextSector()}
                      className="px-5 py-2.5 min-h-[44px] bg-cyan-400 hover:bg-cyan-300 text-black font-semibold text-sm whitespace-nowrap cursor-pointer"
                    >
                      {t.sectorClear.nextSector}
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.returnToTitle()}
                      className="px-4 py-2.5 min-h-[44px] bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-sm whitespace-nowrap cursor-pointer"
                    >
                      {t.sectorClear.mainMenu}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== HANGAR / SKINS & PALETTES ==================== */}
            {showHangar && (
              <div className="absolute inset-0 bg-black/90 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
                <div className="w-full max-w-3xl bg-[#0B0B10] border border-zinc-700 p-5 flex flex-col gap-5 max-h-full overflow-y-auto">
                  <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-3">
                    <div>
                      <h2 className="font-pixel text-lg text-cyan-400">{t.hangar.title}</h2>
                      <p className="text-xs text-zinc-400 mt-0.5 font-mono-tabular">
                        {t.hangar.dataShards}: {unlocks.dataShards}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowHangar(false)}
                      className="px-3.5 py-2 min-h-[40px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-100 cursor-pointer"
                    >
                      {t.hangar.close}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-zinc-200">{t.hangar.shipsTitle}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {SKINS.map((skin) => {
                        const owned = unlocks.skins.includes(skin.id);
                        const selected = unlocks.selectedSkin === skin.id;
                        const skinCopy = t.hangar.skins[skin.id];
                        return (
                          <div
                            key={skin.id}
                            className={`p-3.5 border flex flex-col justify-between gap-3 ${
                              selected ? 'border-cyan-400 bg-zinc-900/90' : 'border-zinc-800 bg-zinc-950'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="font-pixel text-sm text-white">{skinCopy.name}</div>
                                <div className="text-xs text-zinc-400 mt-0.5">{skinCopy.desc}</div>
                              </div>
                              <div className="flex gap-1 shrink-0 mt-1">
                                {skin.colors.map((hex, idx) => (
                                  <span
                                    key={idx}
                                    className="w-3 h-3 border border-zinc-700 inline-block"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {owned ? (
                                <button
                                  type="button"
                                  onClick={() => handleUnlockOrSelectSkin(skin)}
                                  className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold cursor-pointer ${
                                    selected
                                      ? 'bg-cyan-400 text-black'
                                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100'
                                  }`}
                                >
                                  {selected ? t.hangar.selected : t.hangar.select}
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={unlocks.dataShards < skin.cost}
                                    onClick={() => handleUnlockOrSelectSkin(skin)}
                                    className="px-3 py-1.5 min-h-[36px] text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-100 cursor-pointer"
                                  >
                                    {skin.cost} {t.hangar.shardsUnit}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleUnlockSkinViaAd(skin.id)}
                                    className="px-3 py-1.5 min-h-[36px] text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black cursor-pointer"
                                  >
                                    {t.hangar.watchAd}
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-zinc-200">{t.hangar.palettesTitle}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {PALETTES.map((pal) => {
                        const owned = unlocks.palettes.includes(pal.id);
                        const selected = unlocks.selectedPalette === pal.id;
                        const palCopy = t.hangar.palettes[pal.id];
                        return (
                          <div
                            key={pal.id}
                            className={`p-3.5 border flex flex-col justify-between gap-3 ${
                              selected ? 'border-cyan-400 bg-zinc-900/90' : 'border-zinc-800 bg-zinc-950'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="font-pixel text-sm text-white">{palCopy.name}</div>
                                <div className="text-xs text-zinc-400 mt-0.5">{palCopy.desc}</div>
                              </div>
                              <div className="flex gap-1 shrink-0 mt-1">
                                {pal.swatches.map((hex, idx) => (
                                  <span
                                    key={idx}
                                    className="w-3.5 h-3.5 border border-zinc-700 inline-block"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {owned ? (
                                <button
                                  type="button"
                                  onClick={() => handleUnlockOrSelectPalette(pal)}
                                  className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold cursor-pointer ${
                                    selected
                                      ? 'bg-cyan-400 text-black'
                                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100'
                                  }`}
                                >
                                  {selected ? t.hangar.active : t.hangar.apply}
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={unlocks.dataShards < pal.cost}
                                    onClick={() => handleUnlockOrSelectPalette(pal)}
                                    className="px-3 py-1.5 min-h-[36px] text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-100 cursor-pointer"
                                  >
                                    {pal.cost} {t.hangar.shardsUnit}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleUnlockSkinViaAd(pal.id)}
                                    className="px-3 py-1.5 min-h-[36px] text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black cursor-pointer"
                                  >
                                    {t.hangar.watchAd}
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== SETTINGS MODAL ==================== */}
            {showSettings && (
              <div className="absolute inset-0 bg-black/90 flex items-center justify-center p-4 overflow-y-auto">
                <div className="w-full max-w-md bg-[#0B0B10] border border-zinc-700 p-6 flex flex-col gap-4 max-h-full overflow-y-auto">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                    <h2 className="font-pixel text-lg text-cyan-400">{t.settings.title}</h2>
                    <button
                      type="button"
                      onClick={() => setShowSettings(false)}
                      className="px-3 py-1.5 min-h-[36px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-100 cursor-pointer"
                    >
                      {t.settings.done}
                    </button>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-4 py-1">
                      <span className="text-zinc-200">{t.settings.language}</span>
                      <div className="flex items-center gap-1 bg-zinc-900 p-1 border border-zinc-800">
                        {(['en', 'ru'] as const).map((lang) => (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => setSettings((s) => ({ ...s, language: lang }))}
                            className={`px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap ${
                              settings.language === lang
                                ? 'bg-cyan-400 text-black font-semibold'
                                : 'text-zinc-400 hover:text-zinc-100'
                            }`}
                          >
                            {lang === 'en' ? t.settings.langEn : t.settings.langRu}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-1">
                      <span className="text-zinc-200">{t.settings.sfx}</span>
                      <button
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
                        className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold cursor-pointer ${
                          !settings.muted ? 'bg-cyan-400 text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {!settings.muted ? t.settings.on : t.settings.off}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-1">
                      <span className="text-zinc-200">{t.settings.music}</span>
                      <button
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, musicEnabled: !s.musicEnabled }))}
                        className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold cursor-pointer ${
                          settings.musicEnabled ? 'bg-cyan-400 text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {settings.musicEnabled ? t.settings.on : t.settings.off}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-1">
                      <span className="text-zinc-200">{t.settings.difficulty}</span>
                      <div className="flex items-center gap-1 bg-zinc-900 p-1 border border-zinc-800">
                        {(['normal', 'easy'] as const).map((diff) => (
                          <button
                            key={diff}
                            type="button"
                            onClick={() => setSettings((s) => ({ ...s, difficulty: diff }))}
                            className={`px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap ${
                              settings.difficulty === diff
                                ? 'bg-cyan-400 text-black font-semibold'
                                : 'text-zinc-400 hover:text-zinc-100'
                            }`}
                          >
                            {diff === 'normal' ? t.settings.diffNormal : t.settings.diffEasy}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-1">
                      <span className="text-zinc-200">{t.settings.autoFire}</span>
                      <button
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, autoFire: !s.autoFire }))}
                        className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold cursor-pointer ${
                          settings.autoFire ? 'bg-cyan-400 text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {settings.autoFire ? t.settings.on : t.settings.off}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-1">
                      <span className="text-zinc-200">{t.settings.crt}</span>
                      <button
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, crtScanlines: !s.crtScanlines }))}
                        className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold cursor-pointer ${
                          settings.crtScanlines ? 'bg-cyan-400 text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {settings.crtScanlines ? t.settings.on : t.settings.off}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-1">
                      <span className="text-zinc-200">{t.settings.touchUi}</span>
                      <div className="flex items-center gap-1 bg-zinc-900 p-1 border border-zinc-800">
                        {(['auto', 'on', 'off'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setSettings((s) => ({ ...s, touchControls: mode }))}
                            className={`px-2.5 py-1 text-xs font-medium cursor-pointer ${
                              settings.touchControls === mode
                                ? 'bg-cyan-400 text-black font-semibold'
                                : 'text-zinc-400 hover:text-zinc-100'
                            }`}
                          >
                            {mode === 'auto' ? t.settings.auto : mode === 'on' ? t.settings.on : t.settings.off}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {snap.phase !== 'TITLE' && (
                    <div className="pt-2 border-t border-zinc-800 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowSettings(false);
                          engineRef.current?.returnToTitle();
                        }}
                        className="w-full py-2.5 min-h-[42px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer"
                      >
                        {t.settings.exitMenu}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== MOBILE TOUCH UI (GDD v2.0 Section 5.2) ==================== */}
            {showTouchUI && (
              <div className="absolute inset-0 pointer-events-none flex">
                {/* Top corner Pause [II] and Mute [♪] */}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    engineRef.current?.togglePause();
                  }}
                  aria-label="Pause"
                  className="pointer-events-auto absolute top-3 left-3 w-11 h-11 rounded border border-white/30 bg-black/45 text-white font-pixel text-xs flex items-center justify-center"
                >
                  II
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSettings((s) => ({ ...s, muted: !s.muted }));
                  }}
                  aria-label="Mute"
                  className="pointer-events-auto absolute top-3 right-3 w-11 h-11 rounded border border-white/30 bg-black/45 text-white flex items-center justify-center"
                >
                  {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                {/* Left Half: Floating Virtual Thumbstick */}
                <div
                  onPointerDown={onLeftZonePointerDown}
                  onPointerMove={onLeftZonePointerMove}
                  onPointerUp={onLeftZonePointerEnd}
                  onPointerCancel={onLeftZonePointerEnd}
                  className="w-1/2 h-full pointer-events-auto relative"
                >
                  {stickOrigin ? (
                    <div
                      className="fixed w-24 h-24 -ml-12 -mt-12 rounded-full border-2 border-cyan-400/60 bg-cyan-400/10 flex items-center justify-center pointer-events-none"
                      style={{ left: stickOrigin.x, top: stickOrigin.y }}
                    >
                      <div
                        className="w-10 h-10 rounded-full bg-cyan-400/75 border border-white/80"
                        style={{
                          transform: `translate3d(${stickOffset.x}px, ${stickOffset.y}px, 0)`,
                        }}
                      />
                    </div>
                  ) : (
                    <div className="absolute bottom-7 left-6 w-20 h-20 rounded-full border border-white/25 bg-white/5 flex items-center justify-center text-[10px] font-pixel text-white/50 pointer-events-none">
                      +
                    </div>
                  )}
                </div>

                {/* Right Half: POD & FIRE (Hold = Surge) */}
                <div className="w-1/2 h-full relative pointer-events-none">
                  <div className="absolute bottom-6 right-5 flex items-end gap-4 pointer-events-auto">
                    <button
                      type="button"
                      onPointerDown={onPodTouch}
                      className="w-16 h-16 rounded-full border-2 border-amber-400/75 bg-amber-400/20 active:bg-amber-400/50 text-amber-200 font-pixel text-xs flex items-center justify-center shadow-lg"
                    >
                      POD
                    </button>
                    <button
                      type="button"
                      onPointerDown={onFirePointerDown}
                      onPointerUp={onFirePointerUp}
                      onPointerCancel={onFirePointerUp}
                      className={`w-20 h-20 rounded-full border-2 font-pixel text-xs flex flex-col items-center justify-center shadow-lg transition-transform ${
                        touchFireVisual
                          ? 'border-white bg-cyan-400/55 text-white scale-95'
                          : 'border-cyan-400/75 bg-cyan-400/20 text-cyan-200'
                      }`}
                    >
                      <span>{settings.autoFire ? 'SURGE' : 'FIRE'}</span>
                      {snap.surgeRatio > 0.1 && (
                        <span className="text-[10px] font-mono-tabular mt-0.5">
                          {Math.round(snap.surgeRatio * 100)}%
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== SIMULATED AD OVERLAY (1.5s) ==================== */}
            {adOverlay && (
              <div className="absolute inset-0 bg-black/95 flex items-center justify-center p-4 z-50">
                <div className="w-full max-w-sm bg-[#0E0E14] border border-zinc-600 p-6 flex flex-col gap-4 text-center">
                  <div className="font-pixel text-sm text-amber-400">
                    {adOverlay.kind === 'rewarded' ? t.ad.rewardedTitle : t.ad.interstitialTitle}
                  </div>
                  <div className="text-base font-semibold text-white">{adOverlay.title}</div>
                  <div className="text-xs text-zinc-400">{adOverlay.subtitle}</div>
                  <div className="w-full h-2 bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-cyan-400 transition-all duration-100"
                      style={{
                        width: `${Math.max(0, Math.min(100, 100 - (adRemainingMs / adOverlay.durationMs) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="text-xs font-mono-tabular text-zinc-400">
                    {t.ad.completingIn} {(adRemainingMs / 1000).toFixed(1)} s
                  </div>
                  {adOverlay.kind === 'rewarded' && (
                    <button
                      type="button"
                      onClick={() => {
                        const done = adOverlay.onComplete;
                        setAdOverlay(null);
                        done(false);
                      }}
                      className="px-3 py-2 text-xs text-zinc-400 hover:text-zinc-200 underline cursor-pointer"
                    >
                      {t.ad.cancel}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
