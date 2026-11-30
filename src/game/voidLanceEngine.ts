import { VoidLanceAudio } from './voidLanceAudio';
import {
  GameSettings,
  MonetizationSDK,
  PaletteId,
  SkinId,
  loadHiScore,
  loadUnlockState,
  saveHiScore,
  saveUnlockState,
} from './monetization';

export const VIRTUAL_WIDTH = 384;
export const VIRTUAL_HEIGHT = 216;
export const PLAYFIELD_HEIGHT = 192;
export const TILE_SIZE = 12;
export const GRID_ROWS = PLAYFIELD_HEIGHT / TILE_SIZE; // 16 rows
export const LEVEL_COLS = 500;
export const SCROLL_PX_PER_SEC = 48; // 0.8 px/frame @ 60fps
export const SCROLL_PX_PER_FRAME = SCROLL_PX_PER_SEC / 60;
export const CHECKPOINT_1_SCROLL_X = 2160; // 0:45 (col 180)
export const CHECKPOINT_2_SCROLL_X = 5280; // 1:50 (col 440)
export const BOSS_LOCK_SCROLL_X = 5520; // 1:55 (col 460)
export const FIXED_DT = 1000 / 60;

export type GamePhase =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'REVIVE_OFFER'
  | 'GAME_OVER'
  | 'SECTOR_CLEAR';

export type WeaponType = 'NORMAL' | 'R' | 'B' | 'G';
export type CapsuleKind = 'CORE' | 'R' | 'B' | 'G' | 'S';
export type CoreDockState = 'NONE' | 'DOCKED_FRONT' | 'DOCKED_REAR' | 'DETACHED';

export interface EngineSnapshot {
  phase: GamePhase;
  score: number;
  hiScore: number;
  lives: number;
  sector: number;
  shardsEarned: number;
  revivesUsed: number;
  checkpointScrollX: number;
  bossHpRatio: number;
  bossActive: boolean;
  coreState: CoreDockState;
  coreLevel: number;
  weapon: WeaponType;
  speedStage: number; // 0..3
  overdriveActive: boolean;
  surgeRatio: number;
}

// Strict 15-color ZX Spectrum Palette (0..14)
const SPECTRUM_COLORS: readonly string[] = [
  '#000000', // 0: Black
  '#0000D7', // 1: Blue
  '#0000FF', // 2: Bright Blue
  '#D70000', // 3: Red
  '#FF0000', // 4: Bright Red
  '#D700D7', // 5: Magenta
  '#FF00FF', // 6: Bright Magenta
  '#00D700', // 7: Green
  '#00FF00', // 8: Bright Green
  '#00D7D7', // 9: Cyan
  '#00FFFF', // 10: Bright Cyan
  '#D7D700', // 11: Yellow
  '#FFFF00', // 12: Bright Yellow
  '#D7D7D7', // 13: White
  '#FFFFFF', // 14: Bright White
];

const ERA_PALETTES: Record<PaletteId, readonly string[]> = {
  spectrum: SPECTRUM_COLORS,
  green_phosphor: [
    '#020D04',
    '#0A3B14',
    '#146624',
    '#11521C',
    '#1F8A34',
    '#145C20',
    '#2EA844',
    '#19752B',
    '#34C752',
    '#218F38',
    '#4AF06E',
    '#29A844',
    '#6BFF8A',
    '#4FD468',
    '#A8FFB8',
  ],
  amber: [
    '#0E0600',
    '#3D1D00',
    '#6B3500',
    '#572800',
    '#9E4B00',
    '#633000',
    '#BD5E00',
    '#783A00',
    '#DE7600',
    '#8F4800',
    '#FF9D0A',
    '#AB5800',
    '#FFC13B',
    '#D98A1C',
    '#FFE082',
  ],
  gameboy: [
    '#0F380F',
    '#1D471D',
    '#306230',
    '#255225',
    '#4A7A3A',
    '#2B592B',
    '#5C8A38',
    '#306230',
    '#8BAC0F',
    '#306230',
    '#8BAC0F',
    '#5E8222',
    '#9BBC0F',
    '#8BAC0F',
    '#9BBC0F',
  ],
};

// Minimal crisp 3x5 pixel bitmap font for HUD & in-game notices
const PIXEL_FONT: Record<string, string[]> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '001', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['111', '100', '100', '100', '111'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['111', '100', '101', '101', '111'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '111'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '101', '101', '101'],
  N: ['111', '101', '101', '101', '101'],
  O: ['111', '101', '101', '101', '111'],
  P: ['111', '101', '111', '100', '100'],
  Q: ['111', '101', '101', '111', '001'],
  R: ['111', '101', '110', '101', '101'],
  S: ['111', '100', '111', '001', '111'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '101', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  '-': ['000', '000', '111', '000', '000'],
  ':': ['000', '010', '000', '010', '000'],
  '.': ['000', '000', '000', '000', '010'],
  '+': ['000', '010', '111', '010', '000'],
  '!': ['010', '010', '010', '000', '010'],
  '/': ['001', '001', '010', '100', '100'],
  '[': ['110', '100', '100', '100', '110'],
  ']': ['011', '001', '001', '001', '011'],
  '|': ['010', '010', '010', '010', '010'],
  ' ': ['000', '000', '000', '000', '000'],
};

interface PlayerBullet {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  kind: 'pulse' | 'surge1' | 'surge2' | 'core' | 'R' | 'B' | 'G';
  damage: number;
  pierceLeft: number; // for surge1 (hp<=2) or surge2 (infinite small foes)
  bounces: number;
  colorIdx: number;
  age: number;
  baseVy: number;
  hitIds: Set<number>;
}

interface EnemyBullet {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  colorIdx: number;
  age: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  colorIdx: number;
  size: number;
}

type EnemyKind =
  | 'MITE_SWARM'
  | 'LATTICE_WALKER'
  | 'WALL_TURRET_TOP'
  | 'WALL_TURRET_BOT'
  | 'PRISM_BRUTE'
  | 'BACK_STALKER'
  | 'CARGO_POD';

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  baseY: number;
  age: number;
  fireTimer: number;
  hitFlash: number;
  jumped?: boolean;
  squadId?: number;
  dropKind?: CapsuleKind;
}

interface PendingSpawn {
  delayFrames: number;
  fn: () => void;
}

interface LeftWarning {
  y: number;
  timer: number;
}

interface Capsule {
  x: number;
  y: number;
  vx: number;
  kind: CapsuleKind;
  age: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  colorIdx: number;
  life: number;
}

interface WaveTrigger {
  scrollX: number;
  triggered: boolean;
  spawn: () => void;
}

interface BossState {
  active: boolean;
  x: number;
  y: number;
  w: number; // 48
  h: number; // 96
  hp: number; // 120
  maxHp: number;
  phase: 1 | 2;
  age: number;
  shutterOpen: boolean;
  shutterTimer: number;
  shutterOffset: number; // 0 = closed, 16 = open
  fireTimer: number;
  turretToggle: boolean;
  turretTimer: number;
  laserCooldown: number;
  laserTelegraph: number;
  laserActiveTimer: number;
  laserY: number;
  hitFlash: number;
  defeatedTimer: number;
}

export class VoidLanceEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public audio: VoidLanceAudio;

  private phase: GamePhase = 'TITLE';
  private settings: GameSettings;
  private paletteId: PaletteId = 'spectrum';
  private skinId: SkinId = 'lancer_01';

  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private onSnapshot: (snap: EngineSnapshot) => void;
  private snapshotTick = 0;

  // Input state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchFire = false;
  private touchPodQueued = false;
  private podKeyWasDown = false;
  private pauseKeyWasDown = false;
  private fireWasDown = false;

  // Game progress
  private score = 0;
  private hiScore = 0;
  private lives = 3;
  private sector = 1;
  private shardsEarned = 0;
  private revivesUsed = 0;
  private overdriveActive = false;

  private scrollX = 0;
  private checkpointScrollX = 0;
  private bossArenaLocked = false;
  private bossWarningTimer = 0;

  // Player Lancer-01 (24x12 sprite, 10x6 fair core hitbox)
  private playerX = 48;
  private playerY = 90;
  private speedStage = 0; // 0..3 -> 110, 135, 160, 185 px/sec
  private invulnTimer = 0;
  private weapon: WeaponType = 'NORMAL';
  private fireCooldown = 0;
  private autoFireTick = 0;
  private surgeCharge = 0; // 0..60 frames (1.0s = MAX Lv.2)

  // Mag-Core Drone (14x14 px)
  private coreState: CoreDockState = 'NONE';
  private coreLevel = 1;
  private coreX = 0;
  private coreY = 0;
  private coreVx = 0;
  private coreVy = 0;
  private coreDetachTimer = 0;
  private coreRecalling = false;
  private coreFireTimer = 0;
  private coreContactTimer = 0;

  private shakeFrames = 0;
  private shakeIntensity = 0;
  private damageFlashFrames = 0;

  // Level & Entities
  private tileMap: Uint8Array[] = [];
  private destructibleHp = new Map<number, number>();
  private waveTriggers: WaveTrigger[] = [];
  private pendingSpawns: PendingSpawn[] = [];
  private leftWarnings: LeftWarning[] = [];
  private enemies: Enemy[] = [];
  private capsules: Capsule[] = [];
  private floatingTexts: FloatingText[] = [];
  private squadRemaining = new Map<number, number>();
  private nextEntityId = 1;
  private nextSquadId = 1;

  // Object pools
  private playerBullets: PlayerBullet[] = [];
  private enemyBullets: EnemyBullet[] = [];
  private particles: Particle[] = [];

  // Parallax backdrop
  private starsFar: { x: number; y: number; colorIdx: number }[] = [];
  private starsNear: { x: number; y: number; colorIdx: number }[] = [];
  private pillarsBg: { x: number; h: number; top: boolean }[] = [];

  private boss: BossState = {
    active: false,
    x: VIRTUAL_WIDTH,
    y: 48,
    w: 48,
    h: 96,
    hp: 120,
    maxHp: 120,
    phase: 1,
    age: 0,
    shutterOpen: true,
    shutterTimer: 150,
    shutterOffset: 16,
    fireTimer: 40,
    turretToggle: false,
    turretTimer: 65,
    laserCooldown: 210,
    laserTelegraph: 0,
    laserActiveTimer: 0,
    laserY: 96,
    hitFlash: 0,
    defeatedTimer: 0,
  };

  constructor(
    canvas: HTMLCanvasElement,
    settings: GameSettings,
    onSnapshot: (snap: EngineSnapshot) => void
  ) {
    this.canvas = canvas;
    this.canvas.width = VIRTUAL_WIDTH;
    this.canvas.height = VIRTUAL_HEIGHT;
    const context = this.canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;

    this.audio = new VoidLanceAudio();
    this.settings = { ...settings };
    this.audio.setMuted(this.settings.muted);
    this.audio.setMusicEnabled(this.settings.musicEnabled);
    this.onSnapshot = onSnapshot;

    this.hiScore = loadHiScore();
    const unlocks = loadUnlockState();
    this.paletteId = unlocks.selectedPalette;
    this.skinId = unlocks.selectedSkin;

    this.initPools();
    this.initBackdrop();
    this.buildSectorMap(1);
    this.bindKeyboard();
  }

  private initPools(): void {
    this.playerBullets = Array.from({ length: 110 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      w: 6,
      h: 2,
      kind: 'pulse',
      damage: 1,
      pierceLeft: 1,
      bounces: 0,
      colorIdx: 10,
      age: 0,
      baseVy: 0,
      hitIds: new Set<number>(),
    }));

    this.enemyBullets = Array.from({ length: 110 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      colorIdx: 12,
      age: 0,
    }));

    this.particles = Array.from({ length: 160 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      colorIdx: 12,
      size: 2,
    }));
  }

  private initBackdrop(): void {
    this.starsFar = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 37) % VIRTUAL_WIDTH,
      y: (i * 53 + 11) % PLAYFIELD_HEIGHT,
      colorIdx: i % 3 === 0 ? 1 : 13,
    }));
    this.starsNear = Array.from({ length: 26 }, (_, i) => ({
      x: (i * 61 + 19) % VIRTUAL_WIDTH,
      y: (i * 79 + 7) % PLAYFIELD_HEIGHT,
      colorIdx: i % 2 === 0 ? 9 : 14,
    }));
    this.pillarsBg = Array.from({ length: 14 }, (_, i) => ({
      x: i * 52,
      h: 16 + ((i * 29) % 36),
      top: i % 2 === 0,
    }));
  }

  private c(idx: number): string {
    const pal = ERA_PALETTES[this.paletteId] || SPECTRUM_COLORS;
    return pal[idx] ?? pal[14];
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
        e.preventDefault();
      }
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchFire = false;
    this.audio.stopSurgeCharge();
  };

  private bindKeyboard(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.stopMusic();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const delta = Math.min(now - this.lastTime, 100);
      this.lastTime = now;
      this.accumulator += delta;

      while (this.accumulator >= FIXED_DT) {
        this.fixedUpdate();
        this.accumulator -= FIXED_DT;
      }

      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.audio.setMuted(next.muted);
    this.audio.setMusicEnabled(next.musicEnabled);
  }

  public applyCosmetics(skin: SkinId, palette: PaletteId): void {
    this.skinId = skin;
    this.paletteId = palette;
  }

  public setTouchMove(dx: number, dy: number): void {
    this.touchMoveX = dx;
    this.touchMoveY = dy;
  }

  public setTouchFire(pressed: boolean): void {
    this.touchFire = pressed;
  }

  public triggerTouchPod(): void {
    this.touchPodQueued = true;
  }

  public startNewGame(overdrive = false): void {
    this.audio.init();
    this.audio.setBossMode(false);
    this.audio.setMusicEnabled(this.settings.musicEnabled);
    this.audio.startMusic();
    MonetizationSDK.onGameStart();

    this.score = 0;
    this.lives = this.settings.difficulty === 'easy' ? 5 : 3;
    this.sector = 1;
    this.shardsEarned = 0;
    this.revivesUsed = 0;
    this.overdriveActive = overdrive;
    this.damageFlashFrames = 0;

    this.initSector(1, overdrive);
    this.phase = 'PLAYING';
    this.emitSnapshot();
  }

  public startNextSector(): void {
    this.sector += 1;
    this.audio.setBossMode(false);
    this.audio.startMusic();
    this.initSector(this.sector, false, true);
    this.phase = 'PLAYING';
    this.emitSnapshot();
  }

  private initSector(sectorNum: number, overdrive: boolean, keepLoadout = false): void {
    this.scrollX = 0;
    this.checkpointScrollX = 0;
    this.bossArenaLocked = false;
    this.bossWarningTimer = 0;

    this.playerX = 48;
    this.playerY = 90;
    this.invulnTimer = 20;
    this.surgeCharge = 0;
    this.fireCooldown = 0;
    this.audio.stopSurgeCharge();

    if (!keepLoadout) {
      this.speedStage = overdrive ? 1 : 0;
      this.weapon = 'NORMAL';
      this.coreState = overdrive ? 'DOCKED_FRONT' : 'NONE';
      this.coreLevel = overdrive ? 2 : 1;
    } else if (this.coreState === 'DETACHED') {
      this.coreState = 'DOCKED_FRONT';
    }

    this.coreX = this.playerX + 12 + 20;
    this.coreY = this.playerY + 6;
    this.coreRecalling = false;
    this.coreDetachTimer = 0;

    this.clearActivePools();
    this.enemies = [];
    this.pendingSpawns = [];
    this.leftWarnings = [];
    this.capsules = [];
    this.floatingTexts = [];
    this.squadRemaining.clear();
    this.destructibleHp.clear();

    this.boss.active = false;
    this.boss.defeatedTimer = 0;

    this.buildSectorMap(sectorNum);
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.audio.stopSurgeCharge();
      this.audio.playSelect();
      this.emitSnapshot();
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.audio.playSelect();
      this.emitSnapshot();
    }
  }

  public returnToTitle(): void {
    this.audio.stopMusic();
    this.audio.setBossMode(false);
    this.phase = 'TITLE';
    this.emitSnapshot();
  }

  public acceptRevive(): void {
    this.revivesUsed += 1;
    this.lives = 3; // GDD 7: 3 lives + Mag-Core at last checkpoint
    this.clearActivePools();
    this.enemies = [];
    this.pendingSpawns = [];
    this.leftWarnings = [];
    this.invulnTimer = 150;
    if (!this.bossArenaLocked) {
      this.scrollX = this.checkpointScrollX;
      this.rebuildTriggersAfterScroll(this.scrollX);
    }
    this.playerX = 48;
    this.playerY = this.findSafeSpawnY(this.playerX);
    this.coreState = 'DOCKED_FRONT';
    this.coreLevel = Math.max(1, this.coreLevel);
    this.coreRecalling = false;
    this.boss.laserTelegraph = 0;
    this.boss.laserActiveTimer = 0;
    this.boss.laserCooldown = 160;
    this.addFloatingText(this.playerX, this.playerY - 10, 'MAG-CORE READY!', 10);
    this.audio.playPowerup();
    this.audio.startMusic();
    this.phase = 'PLAYING';
    this.emitSnapshot();
  }

  public declineRevive(): void {
    this.finalizeGameOver();
  }

  private finalizeGameOver(): void {
    this.audio.stopMusic();
    this.audio.setBossMode(false);
    this.commitProgress();
    this.phase = 'GAME_OVER';
    this.emitSnapshot();
  }

  private commitProgress(): void {
    this.hiScore = saveHiScore(this.score);
    if (this.shardsEarned > 0) {
      const unlocks = loadUnlockState();
      unlocks.dataShards += this.shardsEarned;
      saveUnlockState(unlocks);
      this.shardsEarned = 0;
    }
  }

  private clearActivePools(): void {
    for (const b of this.playerBullets) b.active = false;
    for (const eb of this.enemyBullets) eb.active = false;
    for (const p of this.particles) p.active = false;
  }

  /**
   * Sector 01 Timeline (48 px/sec = 4 tiles/sec):
   * 0:00-0:20 (0..960px, cols 0..80): Open space, 2x Mite-Swarm, Cargo-Pod Mag-Core at 0:12 (576px)
   * 0:20-0:45 (960..2160px, cols 80..180): Lower platforms + Lattice-Walker, Cargo-Pod [R], Prism-Brute
   * 0:45 (2160px, col 180): CHECKPOINT #1
   * 0:45-1:25 (2160..4080px, cols 180..340): Narrow 72px tunnel (6 open rows), Wall-Turrets, Cargo-Pod [B], Back-Stalker at 1:10 (3360px)
   * 1:25-1:50 (4080..5280px, cols 340..440): Reactor Hall widens, destructible crystal barriers, Cargo-Pod [S] & [G]
   * 1:50 (5280px, col 440): CHECKPOINT #2 + WARNING: ANOMALY DETECTED
   * 1:55 (5520px, col 460): Boss Arena locks, Core-Sentinel welded to right wall
   */
  private buildSectorMap(sectorNum: number): void {
    this.tileMap = Array.from({ length: LEVEL_COLS }, () => new Uint8Array(GRID_ROWS));
    this.destructibleHp.clear();

    const setTile = (col: number, row: number, type: 1 | 2) => {
      if (col < 0 || col >= LEVEL_COLS || row < 0 || row >= GRID_ROWS) return;
      this.tileMap[col][row] = type;
      if (type === 2) {
        this.destructibleHp.set(col * GRID_ROWS + row, 4);
      }
    };

    // 0:20-0:45 (cols 80..176): Station approach lower platforms
    for (let c = 80; c < 176; c++) {
      setTile(c, 15, 1);
      if (c >= 92 && c <= 145) {
        setTile(c, 14, 1);
      }
      if (c >= 112 && c <= 132) {
        setTile(c, 0, 1);
      }
    }

    // 0:45-1:25 (cols 184..336): Narrow tunnel (72 px gap = 6 rows open!)
    for (let c = 184; c < 336; c++) {
      // Gently shift the 6-row opening between rows 4..9 and rows 5..10
      const openTop = c >= 240 && c <= 290 ? 4 : 5;
      const openBot = openTop + 5; // 6 rows * 12px = 72px clearance
      for (let r = 0; r < GRID_ROWS; r++) {
        if (r < openTop || r > openBot) {
          setTile(c, r, 1);
        }
      }
    }

    // 1:25-1:50 (cols 340..436): Reactor Hall widens + destructible crystal partitions
    for (let c = 340; c < 436; c++) {
      setTile(c, 0, 1);
      setTile(c, 15, 1);
      if (c >= 358 && c <= 416) {
        setTile(c, 1, 1);
        setTile(c, 14, 1);
      }
      // Destructible crystal barriers spanning mid-corridor (must shatter with Surge or Mag-Core)
      if (c === 364 || c === 396) {
        for (let r = 2; r <= 13; r++) {
          setTile(c, r, 2);
        }
      }
      if (c >= 376 && c <= 384) {
        setTile(c, 7, 1);
        setTile(c, 8, 1);
      }
    }

    // Boss Chamber walls (cols 452..499): welded ceiling/floor + right wall behind boss
    for (let c = 452; c < LEVEL_COLS; c++) {
      setTile(c, 0, 1);
      setTile(c, 15, 1);
    }

    const hpScale = 1 + (sectorNum - 1) * 0.3;

    this.waveTriggers = [
      // 0:03 — First Mite-Swarm wave (5 drones spaced 0.25s)
      {
        scrollX: 140,
        triggered: false,
        spawn: () => this.spawnMiteSwarmWave(392, 62, 5),
      },
      // 0:08 — Second Mite-Swarm wave
      {
        scrollX: 384,
        triggered: false,
        spawn: () => this.spawnMiteSwarmWave(392, 114, 5),
      },
      // 0:12 (576px) — First Cargo-Pod with Mag-Core!
      {
        scrollX: 576,
        triggered: false,
        spawn: () =>
          this.spawnEnemy('CARGO_POD', 392, 86, {
            dropKind: this.coreState === 'NONE' ? 'CORE' : 'R',
          }),
      },
      // 0:21 (1008px) — Lattice-Walkers on lower platform + Mite-Swarm
      {
        scrollX: 1008,
        triggered: false,
        spawn: () => {
          this.spawnEnemy('LATTICE_WALKER', 392, 152, { hp: Math.round(3 * hpScale) });
          this.spawnMiteSwarmWave(404, 54, 5);
        },
      },
      // 0:27 (1296px) — Second Cargo-Pod [R] Cyan-Wave + Lattice-Walker
      {
        scrollX: 1296,
        triggered: false,
        spawn: () => {
          this.spawnEnemy('CARGO_POD', 392, 74, { dropKind: 'R' });
          this.spawnEnemy('LATTICE_WALKER', 406, 152, { hp: Math.round(3 * hpScale) });
        },
      },
      // 0:34 (1632px) — First Prism-Brute (15 HP) teaching Plasma Surge
      {
        scrollX: 1632,
        triggered: false,
        spawn: () => {
          this.spawnEnemy('PRISM_BRUTE', 394, 82, { hp: Math.round(15 * hpScale) });
        },
      },
      // 0:45 (2160px) — CHECKPOINT #1
      {
        scrollX: CHECKPOINT_1_SCROLL_X,
        triggered: false,
        spawn: () => {
          this.checkpointScrollX = CHECKPOINT_1_SCROLL_X;
          this.addFloatingText(140, 32, 'CHECKPOINT 01!', 12);
          this.audio.playPowerup();
        },
      },
      // 0:48 (2304px) — Tunnel entry Wall-Turrets + Cargo-Pod [B] Ricochet
      {
        scrollX: 2304,
        triggered: false,
        spawn: () => {
          this.spawnEnemy('WALL_TURRET_TOP', 394, 60);
          this.spawnEnemy('WALL_TURRET_BOT', 426, 120);
          this.spawnEnemy('CARGO_POD', 396, 90, { dropKind: 'B' });
        },
      },
      // 0:57 (2736px) — Narrow corridor turrets + Mite-Swarm
      {
        scrollX: 2736,
        triggered: false,
        spawn: () => {
          this.spawnEnemy('WALL_TURRET_TOP', 394, 48);
          this.spawnEnemy('WALL_TURRET_BOT', 430, 108);
          this.spawnMiteSwarmWave(404, 82, 5);
        },
      },
      // 1:10 (3360px) — Back-Stalker rear ambush!
      {
        scrollX: 3360,
        triggered: false,
        spawn: () => {
          this.triggerBackStalker(this.playerY);
          this.pendingSpawns.push({
            delayFrames: 42,
            fn: () => this.triggerBackStalker(Math.max(66, Math.min(116, this.playerY + 12))),
          });
        },
      },
      // 1:13 (3520px) — Tunnel exit turrets (mounted inside cols 291..335 where ceiling=60, floor=132)
      {
        scrollX: 3520,
        triggered: false,
        spawn: () => {
          this.spawnEnemy('WALL_TURRET_TOP', 394, 60);
          this.spawnEnemy('WALL_TURRET_BOT', 418, 120);
        },
      },
      // 1:27 (4176px) — Reactor Hall widens + Cargo-Pod [S] Speed Up
      {
        scrollX: 4176,
        triggered: false,
        spawn: () => {
          this.spawnEnemy('CARGO_POD', 394, 84, { dropKind: 'S' });
          this.spawnMiteSwarmWave(404, 46, 5);
        },
      },
      // 1:36 (4608px) — Reactor Hall Prism-Brute + Cargo-Pod [G] Helix + Back-Stalker
      {
        scrollX: 4608,
        triggered: false,
        spawn: () => {
          this.spawnEnemy('PRISM_BRUTE', 398, 42, { hp: Math.round(15 * hpScale) });
          this.spawnEnemy('CARGO_POD', 410, 134, { dropKind: 'G' });
          this.triggerBackStalker(96);
        },
      },
      // 1:44 (4992px) — Final Reactor gauntlet
      {
        scrollX: 4992,
        triggered: false,
        spawn: () => {
          this.spawnMiteSwarmWave(394, 90, 5);
          this.spawnEnemy('PRISM_BRUTE', 420, 82, { hp: Math.round(15 * hpScale) });
        },
      },
      // 1:50 (5280px) — CHECKPOINT #2 + WARNING: ANOMALY DETECTED
      {
        scrollX: CHECKPOINT_2_SCROLL_X,
        triggered: false,
        spawn: () => {
          this.checkpointScrollX = CHECKPOINT_2_SCROLL_X;
          this.bossWarningTimer = 150;
          this.audio.playBossWarning();
          this.audio.setBossMode(true);
        },
      },
    ];
  }

  private rebuildTriggersAfterScroll(targetScrollX: number): void {
    for (const wt of this.waveTriggers) {
      wt.triggered = targetScrollX > 0 ? wt.scrollX <= targetScrollX : false;
    }
  }

  /** E1 Mite-Swarm: 5 drones spawned at 0.25s (15 frame) intervals */
  private spawnMiteSwarmWave(x: number, baseY: number, count: number): void {
    const squadId = this.nextSquadId++;
    this.squadRemaining.set(squadId, count);
    for (let i = 0; i < count; i++) {
      this.pendingSpawns.push({
        delayFrames: i * 15,
        fn: () => {
          this.enemies.push({
            id: this.nextEntityId++,
            kind: 'MITE_SWARM',
            x,
            y: baseY,
            w: 12,
            h: 10,
            vx: -1.45,
            vy: 0,
            hp: 1,
            maxHp: 1,
            baseY,
            age: 0,
            fireTimer: 95,
            hitFlash: 0,
            squadId,
          });
        },
      });
    }
  }

  /** E5 Back-Stalker: 0.8s (48 frames) left-edge '!' warning before rushing in */
  private triggerBackStalker(y: number): void {
    const clampedY = Math.max(16, Math.min(PLAYFIELD_HEIGHT - 28, y));
    this.leftWarnings.push({ y: clampedY, timer: 48 });
    this.pendingSpawns.push({
      delayFrames: 48,
      fn: () => {
        this.spawnEnemy('BACK_STALKER', -14, clampedY);
      },
    });
  }

  private spawnEnemy(
    kind: EnemyKind,
    x: number,
    y: number,
    opts?: { hp?: number; dropKind?: CapsuleKind }
  ): void {
    const defaults: Record<EnemyKind, { w: number; h: number; hp: number; vx: number }> = {
      MITE_SWARM: { w: 12, h: 10, hp: 1, vx: -1.45 },
      LATTICE_WALKER: { w: 16, h: 16, hp: 3, vx: -0.45 },
      WALL_TURRET_TOP: { w: 14, h: 12, hp: 4, vx: 0 },
      WALL_TURRET_BOT: { w: 14, h: 12, hp: 4, vx: 0 },
      PRISM_BRUTE: { w: 24, h: 24, hp: 15, vx: -0.45 },
      BACK_STALKER: { w: 14, h: 12, hp: 2, vx: 1.75 },
      CARGO_POD: { w: 16, h: 14, hp: 2, vx: -0.85 },
    };
    const d = defaults[kind];
    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      x,
      y,
      w: d.w,
      h: d.h,
      vx: d.vx,
      vy: 0,
      hp: opts?.hp ?? d.hp,
      maxHp: opts?.hp ?? d.hp,
      baseY: y,
      age: 0,
      fireTimer: kind === 'WALL_TURRET_TOP' || kind === 'WALL_TURRET_BOT' ? 60 : 75,
      hitFlash: 0,
      jumped: false,
      dropKind: opts?.dropKind,
    });
  }

  private findSafeSpawnY(x: number): number {
    for (let testY = 84; testY < 156; testY += 12) {
      if (!this.collidesWithTileMap(x, testY, 24, 12)) return testY;
    }
    return 84;
  }

  private fixedUpdate(): void {
    const gp = this.pollGamepad();

    const pauseNow = this.keys.has('KeyP') || this.keys.has('Escape') || gp.pause;
    if (pauseNow && !this.pauseKeyWasDown) {
      if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
        this.togglePause();
      }
    }
    this.pauseKeyWasDown = pauseNow;

    if (this.phase !== 'PLAYING') {
      this.updateStarsOnly();
      return;
    }

    if (this.shakeFrames > 0) this.shakeFrames--;
    if (this.damageFlashFrames > 0) this.damageFlashFrames--;

    // Scrolling (48 px/sec = 0.8 px/frame, stops at Boss Arena)
    if (!this.bossArenaLocked) {
      this.scrollX += SCROLL_PX_PER_FRAME;
      if (this.scrollX >= BOSS_LOCK_SCROLL_X) {
        this.scrollX = BOSS_LOCK_SCROLL_X;
        this.bossArenaLocked = true;
        this.activateBoss();
      }
    }

    // Wave triggers & delayed spawns
    for (const wt of this.waveTriggers) {
      if (!wt.triggered && this.scrollX >= wt.scrollX) {
        wt.triggered = true;
        wt.spawn();
      }
    }

    for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
      this.pendingSpawns[i].delayFrames--;
      if (this.pendingSpawns[i].delayFrames <= 0) {
        const fn = this.pendingSpawns[i].fn;
        this.pendingSpawns.splice(i, 1);
        fn();
      }
    }

    for (let i = this.leftWarnings.length - 1; i >= 0; i--) {
      this.leftWarnings[i].timer--;
      if (this.leftWarnings[i].timer <= 0) this.leftWarnings.splice(i, 1);
    }

    if (this.bossWarningTimer > 0) this.bossWarningTimer--;

    this.updateStarsOnly();
    this.updatePlayer(gp);
    this.updateMagCore();
    this.updatePlayerBullets();
    this.updateEnemies();
    this.updateBoss();
    this.updateEnemyBullets();
    this.updateCapsules();
    this.updateParticles();
    this.updateFloatingTexts();

    this.snapshotTick++;
    if (this.snapshotTick % 6 === 0) {
      this.emitSnapshot();
    }
  }

  private updateStarsOnly(): void {
    const speedFactor = this.bossArenaLocked ? 0.3 : 1;
    for (const s of this.starsFar) {
      s.x -= 0.25 * speedFactor;
      if (s.x < 0) s.x += VIRTUAL_WIDTH;
    }
    for (const s of this.starsNear) {
      s.x -= 0.65 * speedFactor;
      if (s.x < 0) s.x += VIRTUAL_WIDTH;
    }
    for (const p of this.pillarsBg) {
      p.x -= 0.4 * speedFactor;
      if (p.x < -36) p.x += 14 * 52;
    }
  }

  private pollGamepad(): { dx: number; dy: number; fire: boolean; pod: boolean; pause: boolean } {
    let dx = 0;
    let dy = 0;
    let fire = false;
    let pod = false;
    let pause = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      if (Math.abs(pad.axes[0] ?? 0) > 0.25) dx = pad.axes[0];
      if (Math.abs(pad.axes[1] ?? 0) > 0.25) dy = pad.axes[1];
      if (pad.buttons[14]?.pressed) dx = -1;
      if (pad.buttons[15]?.pressed) dx = 1;
      if (pad.buttons[12]?.pressed) dy = -1;
      if (pad.buttons[13]?.pressed) dy = 1;
      if (pad.buttons[0]?.pressed || pad.buttons[2]?.pressed) fire = true;
      if (pad.buttons[1]?.pressed || pad.buttons[3]?.pressed) pod = true;
      if (pad.buttons[9]?.pressed) pause = true;
    }
    return { dx, dy, fire, pod, pause };
  }

  private updatePlayer(gp: { dx: number; dy: number; fire: boolean; pod: boolean }): void {
    // Zero-inertia movement: 110 / 135 / 160 / 185 px/sec
    let ix = this.touchMoveX + gp.dx;
    let iy = this.touchMoveY + gp.dy;

    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) ix -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) ix += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) iy -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) iy += 1;

    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }

    const speedsPxPerSec = [110, 135, 160, 185];
    const speedPxPerFrame = (speedsPxPerSec[this.speedStage] ?? 185) / 60;
    this.playerX = Math.max(4, Math.min(VIRTUAL_WIDTH - 28, this.playerX + ix * speedPxPerFrame));
    this.playerY = Math.max(2, Math.min(PLAYFIELD_HEIGHT - 14, this.playerY + iy * speedPxPerFrame));

    // Engine trail
    if (this.snapshotTick % 2 === 0) {
      this.spawnParticle(this.playerX - 1, this.playerY + 5 + (Math.random() - 0.5) * 2, -1.6, 0, 10, 10, 1);
    }

    // POD toggle
    const podDown =
      this.keys.has('KeyX') ||
      this.keys.has('KeyK') ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      gp.pod ||
      this.touchPodQueued;
    if (podDown && !this.podKeyWasDown) {
      this.handlePodToggle();
    }
    this.podKeyWasDown = podDown;
    this.touchPodQueued = false;

    // Fire / Plasma Surge
    const fireDown =
      this.keys.has('Space') ||
      this.keys.has('KeyZ') ||
      this.keys.has('KeyJ') ||
      gp.fire ||
      this.touchFire;

    if (this.fireCooldown > 0) this.fireCooldown--;

    // Auto-fire (6 shots/sec = every 10 frames) when not holding Surge
    if (this.settings.autoFire) {
      this.autoFireTick++;
      if (this.autoFireTick >= 10 && !fireDown) {
        this.autoFireTick = 0;
        this.firePrimaryWeapon();
      }
    }

    if (fireDown) {
      if (!this.fireWasDown && !this.settings.autoFire && this.fireCooldown === 0) {
        this.firePrimaryWeapon();
        this.fireCooldown = 9;
      }
      if (this.surgeCharge < 60) {
        this.surgeCharge++;
      }
      if (this.surgeCharge >= 12) {
        this.audio.updateSurgeCharge(this.surgeCharge / 60);
      }
      if (this.surgeCharge >= 60 && this.snapshotTick % 3 === 0) {
        this.spawnParticle(
          this.playerX + 24,
          this.playerY + 6 + (Math.random() - 0.5) * 8,
          -0.6,
          (Math.random() - 0.5) * 0.8,
          8,
          12,
          1
        );
      }
    } else if (this.fireWasDown) {
      this.audio.stopSurgeCharge();
      // 0.4s (24 frames) -> Surge Lv.1; >= 1.0s (60 frames) -> Surge Lv.2 (MAX)
      if (this.surgeCharge >= 60) {
        this.firePlasmaSurge(2);
      } else if (this.surgeCharge >= 24) {
        this.firePlasmaSurge(1);
      }
      this.surgeCharge = 0;
    }
    this.fireWasDown = fireDown;

    if (this.invulnTimer > 0) {
      this.invulnTimer--;
      return;
    }

    const hb = this.getPlayerHitbox();
    if (this.collidesWithTileMap(hb.x, hb.y, hb.w, hb.h)) {
      this.killPlayer();
    }
  }

  private getPlayerHitbox(): { x: number; y: number; w: number; h: number } {
    if (this.settings.difficulty === 'easy') {
      return { x: this.playerX + 6, y: this.playerY + 3, w: 12, h: 6 };
    }
    return { x: this.playerX + 4, y: this.playerY + 2, w: 16, h: 8 };
  }

  private handlePodToggle(): void {
    if (this.coreState === 'NONE') return;
    if (this.coreState === 'DOCKED_FRONT') {
      this.coreState = 'DETACHED';
      this.coreRecalling = false;
      this.coreDetachTimer = 24; // 0.4s burst at 220 px/sec
      this.coreVx = 220 / 60;
      this.coreVy = 0;
      this.audio.playPodAction(true);
    } else if (this.coreState === 'DOCKED_REAR') {
      this.coreState = 'DETACHED';
      this.coreRecalling = false;
      this.coreDetachTimer = 24;
      this.coreVx = -220 / 60;
      this.coreVy = 0;
      this.audio.playPodAction(true);
    } else if (this.coreState === 'DETACHED') {
      this.coreRecalling = !this.coreRecalling;
      this.audio.playPodAction(false);
    }
  }

  private updateMagCore(): void {
    if (this.coreState === 'NONE') return;

    const shipCenterX = this.playerX + 12;
    const shipCenterY = this.playerY + 6;

    if (this.coreState === 'DOCKED_FRONT') {
      this.coreX = shipCenterX + 20;
      this.coreY = shipCenterY;
    } else if (this.coreState === 'DOCKED_REAR') {
      this.coreX = shipCenterX - 16;
      this.coreY = shipCenterY;
    } else {
      // DETACHED
      if (this.coreRecalling) {
        // Flies toward player at 260 px/sec (4.33 px/frame), ignoring walls
        const dx = shipCenterX - this.coreX;
        const dy = shipCenterY - this.coreY;
        const dist = Math.hypot(dx, dy);
        if (dist < 14) {
          this.coreRecalling = false;
          this.coreState = this.coreX >= shipCenterX ? 'DOCKED_FRONT' : 'DOCKED_REAR';
          this.audio.playPodAction(false);
          return;
        }
        const recallSpeed = 260 / 60;
        this.coreX += (dx / dist) * recallSpeed;
        this.coreY += (dy / dist) * recallSpeed;
      } else {
        if (this.coreDetachTimer > 0) {
          this.coreDetachTimer--;
          this.coreX += this.coreVx;
          this.coreY += this.coreVy;
        } else {
          this.coreVx *= 0.85;
          this.coreX += this.coreVx;
        }

        // Slowly align to player's Y at 50 px/sec (0.833 px/frame)
        const dy = shipCenterY - this.coreY;
        const alignSpeed = 50 / 60;
        this.coreY += Math.sign(dy) * Math.min(Math.abs(dy), alignSpeed);

        this.coreX = Math.max(10, Math.min(VIRTUAL_WIDTH - 14, this.coreX));
        this.coreY = Math.max(12, Math.min(PLAYFIELD_HEIGHT - 12, this.coreY));

        // Autonomous aim toward nearest enemy
        this.coreFireTimer++;
        const interval = this.coreLevel === 3 ? 16 : 24;
        if (this.coreFireTimer >= interval) {
          this.coreFireTimer = 0;
          this.fireDetachedCore();
        }
      }
    }

    // Contact ramming: 2 HP every 0.15s (9 frames)
    if (this.coreContactTimer > 0) this.coreContactTimer--;
    const half = 7; // 14x14 px
    if (this.coreContactTimer === 0) {
      let hitSomething = false;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (this.aabbOverlap(this.coreX - half, this.coreY - half, 14, 14, e.x, e.y, e.w, e.h)) {
          this.damageEnemy(i, 2);
          hitSomething = true;
        }
      }
      if (this.boss.active && this.boss.defeatedTimer === 0) {
        const coreBoxX = this.boss.x + 2;
        const coreBoxY = this.boss.y + 36;
        if (
          this.boss.shutterOffset >= 10 &&
          this.aabbOverlap(this.coreX - half, this.coreY - half, 14, 14, coreBoxX, coreBoxY, 22, 24)
        ) {
          this.damageBossCore(2);
          hitSomething = true;
        }
      }
      if (hitSomething) {
        this.coreContactTimer = 9;
      }
    }
  }

  private countActivePulseShots(): number {
    let n = 0;
    for (const b of this.playerBullets) {
      if (b.active && b.kind === 'pulse') n++;
    }
    return n;
  }

  private firePrimaryWeapon(): void {
    // Max 4 Pulse Shots on screen simultaneously (360 px/sec = 6 px/frame)
    if (this.countActivePulseShots() < 4) {
      this.spawnPlayerBullet(this.playerX + 22, this.playerY + 5, 6.0, 0, 7, 2, 'pulse', 1, 1, 0, 14);
    }

    if (this.coreState === 'DOCKED_FRONT' || this.coreState === 'DOCKED_REAR') {
      const dir = this.coreState === 'DOCKED_FRONT' ? 1 : -1;
      const cx = this.coreX + dir * 7;
      const cy = this.coreY;

      if (this.coreLevel === 1 || this.weapon === 'NORMAL') {
        // Lv.1: 2 diagonal shots + basic forward beam
        this.spawnPlayerBullet(cx, cy - 1, 5.8 * dir, 0, 7, 2, 'core', 1, 1, 0, 12);
        this.spawnPlayerBullet(cx, cy - 2, 5.0 * dir, -2.0, 5, 2, 'core', 1, 1, 0, 10);
        this.spawnPlayerBullet(cx, cy + 1, 5.0 * dir, 2.0, 5, 2, 'core', 1, 1, 0, 10);
        this.audio.playShoot('normal');
        return;
      }

      if (this.weapon === 'R') {
        // [R] Cyan-Wave: wide horizontal wave beam (6x24 / 3x24 vertical crescent)
        this.spawnPlayerBullet(cx, cy - 12, 6.8 * dir, 0, 4, 24, 'R', 2, 3, 0, 10);
        if (this.coreLevel >= 3) {
          this.spawnPlayerBullet(cx - dir * 8, cy - 16, 6.8 * dir, 0, 4, 32, 'R', 2, 4, 0, 14);
        }
        this.audio.playShoot('R');
        return;
      }

      if (this.weapon === 'B') {
        // [B] Ricochet: 2 beams at +/- 45 deg bouncing up to 3 times off floor/ceiling
        this.spawnPlayerBullet(cx, cy - 2, 4.4 * dir, -4.4, 5, 5, 'B', 2, 1, 3, 2);
        this.spawnPlayerBullet(cx, cy - 2, 4.4 * dir, 4.4, 5, 5, 'B', 2, 1, 3, 10);
        if (this.coreLevel >= 3) {
          this.spawnPlayerBullet(cx, cy - 2, 5.4 * dir, -2.4, 5, 5, 'B', 2, 1, 3, 12);
          this.spawnPlayerBullet(cx, cy - 2, 5.4 * dir, 2.4, 5, 5, 'B', 2, 1, 3, 12);
        }
        this.audio.playShoot('B');
        return;
      }

      if (this.weapon === 'G') {
        // [G] Helix: wavy spiral blobs gently tracking Y toward targets
        this.spawnPlayerBullet(cx, cy - 3, 4.8 * dir, -1.2, 6, 4, 'G', 2, 1, 0, 8);
        this.spawnPlayerBullet(cx, cy + 1, 4.8 * dir, 1.2, 6, 4, 'G', 2, 1, 0, 8);
        if (this.coreLevel >= 3) {
          this.spawnPlayerBullet(cx, cy - 5, 5.2 * dir, -2.2, 6, 4, 'G', 2, 1, 0, 12);
          this.spawnPlayerBullet(cx, cy + 3, 5.2 * dir, 2.2, 6, 4, 'G', 2, 1, 0, 12);
        }
        this.audio.playShoot('G');
        return;
      }
    }

    this.audio.playShoot('normal');
  }

  private fireDetachedCore(): void {
    let tx = this.coreX + 80;
    let ty = this.coreY;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.coreX, e.y - this.coreY);
      if (d < bestDist) {
        bestDist = d;
        tx = e.x + e.w / 2;
        ty = e.y + e.h / 2;
      }
    }
    if (this.boss.active && this.boss.defeatedTimer === 0 && this.enemies.length === 0) {
      tx = this.boss.x + 12;
      ty = this.boss.y + 48;
    }

    const angle = Math.atan2(ty - this.coreY, tx - this.coreX);
    const spd = 5.2;
    this.spawnPlayerBullet(
      this.coreX,
      this.coreY - 1,
      Math.cos(angle) * spd,
      Math.sin(angle) * spd,
      5,
      3,
      'core',
      1,
      1,
      0,
      12
    );
    if (this.coreLevel >= 2) {
      this.spawnPlayerBullet(
        this.coreX,
        this.coreY - 1,
        Math.cos(angle + 0.18) * spd,
        Math.sin(angle + 0.18) * spd,
        5,
        3,
        'core',
        1,
        1,
        0,
        10
      );
      this.spawnPlayerBullet(
        this.coreX,
        this.coreY - 1,
        Math.cos(angle - 0.18) * spd,
        Math.sin(angle - 0.18) * spd,
        5,
        3,
        'core',
        1,
        1,
        0,
        10
      );
    }
  }

  /** Surge Lv.1 (16x6, 4 HP, 420 px/sec) | Surge Lv.2 (32x10, 12 HP, 480 px/sec) */
  private firePlasmaSurge(level: 1 | 2): void {
    const bx = this.playerX + 22;
    const isMax = level === 2;
    const by = this.playerY + (isMax ? 1 : 3);
    const w = isMax ? 32 : 16;
    const h = isMax ? 10 : 6;
    const vx = isMax ? 480 / 60 : 420 / 60;
    const dmg = isMax ? 12 : 4;
    const pierce = isMax ? 999 : 4;

    this.spawnPlayerBullet(bx, by, vx, 0, w, h, isMax ? 'surge2' : 'surge1', dmg, pierce, 0, isMax ? 10 : 12);
    this.audio.playSurgeFire(isMax);

    if (isMax) {
      this.triggerShake(8, 3);
      for (let i = 0; i < 12; i++) {
        this.spawnParticle(
          bx,
          this.playerY + 6,
          (Math.random() - 0.2) * 3,
          (Math.random() - 0.5) * 3,
          14,
          14,
          2
        );
      }
    }
  }

  private spawnPlayerBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    w: number,
    h: number,
    kind: PlayerBullet['kind'],
    damage: number,
    pierceLeft: number,
    bounces: number,
    colorIdx: number
  ): void {
    for (const b of this.playerBullets) {
      if (!b.active) {
        b.active = true;
        b.x = x;
        b.y = y;
        b.vx = vx;
        b.vy = vy;
        b.baseVy = vy;
        b.w = w;
        b.h = h;
        b.kind = kind;
        b.damage = damage;
        b.pierceLeft = pierceLeft;
        b.bounces = bounces;
        b.colorIdx = colorIdx;
        b.age = 0;
        b.hitIds.clear();
        return;
      }
    }
  }

  private updatePlayerBullets(): void {
    for (const b of this.playerBullets) {
      if (!b.active) continue;
      b.age++;

      // [G] Helix sinusoidal wave + gentle Y-tracking toward nearest enemy
      if (b.kind === 'G') {
        let nearestY = b.y;
        let bestDist = 140;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bestDist) {
            bestDist = d;
            nearestY = e.y + e.h / 2;
          }
        }
        if (this.boss.active && this.boss.defeatedTimer === 0 && bestDist > 100) {
          nearestY = this.boss.y + 48;
        }
        const wave = Math.cos(b.age * 0.35) * 1.9 * (b.baseVy >= 0 ? 1 : -1);
        const trackY = Math.sign(nearestY - b.y) * 0.55;
        b.vy = wave + trackY;
      }

      const nextX = b.x + b.vx;
      const nextY = b.y + b.vy;

      // Tile collision & [B] Ricochet
      if (this.collidesWithTileMap(nextX, nextY, b.w, b.h, b.damage)) {
        if (b.kind === 'B' && b.bounces > 0) {
          if (this.collidesWithTileMap(b.x, nextY, b.w, b.h, 0)) {
            b.vy = -b.vy;
          } else {
            b.vx = -b.vx;
          }
          b.bounces--;
          this.spawnParticle(b.x, b.y, 0, 0, 8, 10, 2);
          continue;
        } else {
          b.active = false;
          this.spawnParticle(nextX, nextY, -b.vx * 0.25, (Math.random() - 0.5) * 2, 8, b.colorIdx, 1);
          continue;
        }
      }

      // Playfield top/bottom bounce for [B]
      if (b.kind === 'B' && b.bounces > 0 && (nextY <= 1 || nextY + b.h >= PLAYFIELD_HEIGHT - 1)) {
        b.vy = -b.vy;
        b.bounces--;
      }

      b.x = nextX;
      b.y = nextY;

      if (b.x < -40 || b.x > VIRTUAL_WIDTH + 40 || b.y < -20 || b.y > PLAYFIELD_HEIGHT + 20) {
        b.active = false;
        continue;
      }

      // Enemy collision
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (b.hitIds.has(e.id)) continue;
        if (this.aabbOverlap(b.x, b.y, b.w, b.h, e.x, e.y, e.w, e.h)) {
          b.hitIds.add(e.id);
          const preHp = e.hp;
          this.damageEnemy(i, b.damage);

          if (b.kind === 'surge2') {
            // Surge Lv.2 flies through all small enemies
            continue;
          } else if (b.kind === 'surge1' && preHp <= 2 && b.pierceLeft > 1) {
            // Surge Lv.1 pierces enemies with HP <= 2
            b.pierceLeft--;
            continue;
          } else if (b.kind === 'R' && preHp <= 2 && b.pierceLeft > 1) {
            b.pierceLeft--;
            continue;
          } else {
            b.active = false;
            break;
          }
        }
      }

      if (!b.active) continue;

      // Boss Core-Sentinel collision
      if (this.boss.active && this.boss.defeatedTimer === 0) {
        // Central channel (y+34 .. y+62) is open when shutterOffset === 16
        const coreBoxX = this.boss.x + 2;
        const coreBoxY = this.boss.y + 36;
        const shutterTopH = Math.max(0, 14 - this.boss.shutterOffset);
        const shutterBotY = this.boss.y + 48 + this.boss.shutterOffset;
        const shutterBotH = Math.max(0, 14 - this.boss.shutterOffset);

        const hitShutterTop =
          shutterTopH > 0 && this.aabbOverlap(b.x, b.y, b.w, b.h, this.boss.x, this.boss.y + 34, 8, shutterTopH);
        const hitShutterBot =
          shutterBotH > 0 && this.aabbOverlap(b.x, b.y, b.w, b.h, this.boss.x, shutterBotY, 8, shutterBotH);

        if (hitShutterTop || hitShutterBot) {
          b.active = false;
          this.audio.playArmorDeflect();
          this.spawnParticle(b.x, b.y, -1.6, (Math.random() - 0.5) * 2.5, 8, 13, 2);
          continue;
        }

        // Vulnerable core flush at central entrance (22x24)
        if (this.aabbOverlap(b.x, b.y, b.w, b.h, coreBoxX, coreBoxY, 22, 24)) {
          this.damageBossCore(b.damage);
          b.active = false;
          continue;
        }

        // Invulnerable armor plates ONLY on top hull, bottom hull, and rear housing behind the core
        const hitTopArmor = this.aabbOverlap(b.x, b.y, b.w, b.h, this.boss.x, this.boss.y, this.boss.w, 34);
        const hitBotArmor = this.aabbOverlap(b.x, b.y, b.w, b.h, this.boss.x, this.boss.y + 62, this.boss.w, 34);
        const hitRearArmor = this.aabbOverlap(
          b.x,
          b.y,
          b.w,
          b.h,
          this.boss.x + 24,
          this.boss.y + 34,
          this.boss.w - 24,
          28
        );
        if (hitTopArmor || hitBotArmor || hitRearArmor) {
          b.active = false;
          this.audio.playArmorDeflect();
          this.spawnParticle(b.x, b.y, -1.5, (Math.random() - 0.5) * 2, 7, 14, 1);
        }
      }
    }
  }

  private damageEnemy(index: number, dmg: number): void {
    const e = this.enemies[index];
    if (!e) return;
    e.hp -= dmg;
    e.hitFlash = 3;

    if (e.hp <= 0) {
      this.enemies.splice(index, 1);
      const ptsMap: Record<EnemyKind, number> = {
        MITE_SWARM: 100,
        LATTICE_WALKER: 300,
        WALL_TURRET_TOP: 400,
        WALL_TURRET_BOT: 400,
        PRISM_BRUTE: 1000,
        BACK_STALKER: 250,
        CARGO_POD: 200,
      };
      this.score += ptsMap[e.kind];

      if (e.squadId !== undefined) {
        const rem = (this.squadRemaining.get(e.squadId) ?? 1) - 1;
        this.squadRemaining.set(e.squadId, rem);
        if (rem <= 0) {
          this.score += 500;
          this.shardsEarned += 3;
          this.addFloatingText(e.x - 10, e.y - 6, '+500 SQUAD!', 12);
          this.audio.playPowerup();
        }
      }

      if (e.kind === 'PRISM_BRUTE') {
        this.shardsEarned += 4;
        this.triggerShake(6, 2);
        this.audio.playExplosion(true);
      } else {
        this.audio.playExplosion(false);
      }

      if (e.kind === 'CARGO_POD' && e.dropKind) {
        this.capsules.push({
          x: e.x,
          y: e.y,
          vx: -0.65,
          kind: e.dropKind,
          age: 0,
        });
      }

      const count = e.kind === 'PRISM_BRUTE' ? 18 : 9;
      for (let k = 0; k < count; k++) {
        this.spawnParticle(
          e.x + e.w / 2,
          e.y + e.h / 2,
          (Math.random() - 0.5) * 3.4,
          (Math.random() - 0.5) * 3.4,
          16 + Math.random() * 14,
          k % 2 === 0 ? 12 : 4,
          k % 3 === 0 ? 2 : 1
        );
      }
    } else {
      this.audio.playHit();
    }
  }

  private updateEnemies(): void {
    const scrollStep = this.bossArenaLocked ? 0 : SCROLL_PX_PER_FRAME;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.age++;
      if (e.hitFlash > 0) e.hitFlash--;

      if (e.kind === 'MITE_SWARM') {
        e.x += e.vx;
        e.y = e.baseY + Math.sin(e.age * 0.08) * 24;
        e.y = Math.max(8, Math.min(PLAYFIELD_HEIGHT - 16, e.y));
        e.fireTimer--;
        if (e.fireTimer <= 0 && e.x < VIRTUAL_WIDTH - 24 && e.x > 40) {
          e.fireTimer = 120;
          this.fireAimedBullet(e.x, e.y + 4, 1.9, 12);
        }
      } else if (e.kind === 'LATTICE_WALKER') {
        e.x += e.vx - scrollStep * 0.4;
        if (!e.jumped && Math.abs(e.x - this.playerX) < 120) {
          e.jumped = true;
          e.vy = -2.4;
          // Fires 1 orb at 45 deg toward player
          const dirX = this.playerX < e.x ? -1.8 : 1.8;
          this.spawnEnemyBullet(e.x + 6, e.y, dirX, -1.8, 4, 12);
        }
        if (e.jumped) {
          e.vy += 0.1;
          e.y += e.vy;
          if (e.y >= e.baseY) {
            e.y = e.baseY;
            e.vy = 0;
          }
        }
      } else if (e.kind === 'WALL_TURRET_TOP' || e.kind === 'WALL_TURRET_BOT') {
        e.x -= scrollStep;
        e.fireTimer--;
        if (e.fireTimer <= 0 && e.x < VIRTUAL_WIDTH - 12 && e.x > 20) {
          e.fireTimer = 120; // Every 2.0 sec aimed shot
          this.fireAimedBullet(e.x + 6, e.y + (e.kind === 'WALL_TURRET_TOP' ? 10 : 2), 2.1, 6);
        }
      } else if (e.kind === 'PRISM_BRUTE') {
        e.x += e.vx - scrollStep * 0.35;
        e.y += Math.sin(e.age * 0.035) * 0.4;
        e.fireTimer--;
        if (e.fireTimer <= 0 && e.x < VIRTUAL_WIDTH - 16) {
          e.fireTimer = 85;
          // 3-bullet fan
          this.spawnEnemyBullet(e.x, e.y + 10, -2.2, -0.8, 4, 4);
          this.spawnEnemyBullet(e.x, e.y + 12, -2.4, 0, 4, 12);
          this.spawnEnemyBullet(e.x, e.y + 14, -2.2, 0.8, 4, 4);
        }
      } else if (e.kind === 'BACK_STALKER') {
        e.x += e.vx;
        const dy = this.playerY - e.y;
        e.y += Math.sign(dy) * Math.min(Math.abs(dy) * 0.04, 0.75);
      } else if (e.kind === 'CARGO_POD') {
        e.x += e.vx;
      }

      if (e.x < -36 || e.x > VIRTUAL_WIDTH + 60) {
        this.enemies.splice(i, 1);
        continue;
      }

      if (this.invulnTimer === 0) {
        const hb = this.getPlayerHitbox();
        if (this.aabbOverlap(hb.x, hb.y, hb.w, hb.h, e.x, e.y, e.w, e.h)) {
          this.killPlayer();
          return;
        }
      }
    }
  }

  /** Boss: CORE-SENTINEL (48x96 welded to right wall, exposed Core at front channel) */
  private activateBoss(): void {
    const baseHp = this.settings.difficulty === 'easy' ? 85 : 110;
    const hp = baseHp + (this.sector - 1) * 35;
    this.boss = {
      active: true,
      x: VIRTUAL_WIDTH,
      y: 48,
      w: 48,
      h: 96,
      hp,
      maxHp: hp,
      phase: 1,
      age: 0,
      shutterOpen: true,
      shutterTimer: 160,
      shutterOffset: 16,
      fireTimer: 45,
      turretToggle: false,
      turretTimer: 65,
      laserCooldown: 210,
      laserTelegraph: 0,
      laserActiveTimer: 0,
      laserY: 96,
      hitFlash: 0,
      defeatedTimer: 0,
    };
    this.addFloatingText(118, 86, 'CORE-SENTINEL', 4);
  }

  private damageBossCore(dmg: number): void {
    if (!this.boss.active || this.boss.defeatedTimer > 0) return;
    this.boss.hp -= dmg;
    this.boss.hitFlash = 3;
    this.score += dmg * 15;
    this.audio.playHit();

    if (this.boss.hp / this.boss.maxHp < 0.5 && this.boss.phase === 1) {
      this.boss.phase = 2;
      this.triggerShake(8, 3);
      this.addFloatingText(this.boss.x - 40, this.boss.y + 12, 'RAGE PHASE!', 4);
    }

    if (this.boss.hp <= 0) {
      this.boss.hp = 0;
      this.boss.defeatedTimer = 110;
      this.triggerShake(26, 4);
      this.audio.playExplosion(true);
      this.score += 10000;
      this.shardsEarned += 20 + this.sector * 5;
      for (const eb of this.enemyBullets) eb.active = false;
    }
    this.emitSnapshot();
  }

  private updateBoss(): void {
    if (!this.boss.active) return;

    if (this.boss.defeatedTimer > 0) {
      this.boss.defeatedTimer--;
      if (this.boss.defeatedTimer % 8 === 0) {
        this.audio.playExplosion(this.boss.defeatedTimer % 24 === 0);
        for (let k = 0; k < 10; k++) {
          this.spawnParticle(
            this.boss.x + Math.random() * this.boss.w,
            this.boss.y + Math.random() * this.boss.h,
            (Math.random() - 0.5) * 4,
            (Math.random() - 0.5) * 4,
            24,
            k % 2 === 0 ? 12 : 10,
            2
          );
        }
      }
      if (this.boss.defeatedTimer === 0) {
        this.boss.active = false;
        this.audio.stopMusic();
        this.audio.setBossMode(false);
        this.commitProgress();
        this.phase = 'SECTOR_CLEAR';
        this.emitSnapshot();
        MonetizationSDK.onLevelComplete(this.sector, this.score);
      }
      return;
    }

    this.boss.age++;
    if (this.boss.hitFlash > 0) this.boss.hitFlash--;

    // Slide in until welded to right wall (x = 336)
    if (this.boss.x > VIRTUAL_WIDTH - this.boss.w) {
      this.boss.x -= 0.8;
    }

    // Shutter state machine
    this.boss.shutterTimer--;
    if (this.boss.shutterTimer <= 0) {
      this.boss.shutterOpen = !this.boss.shutterOpen;
      if (this.boss.phase === 1) {
        this.boss.shutterTimer = this.boss.shutterOpen ? 150 : 90; // 2.5s open / 1.5s closed
      } else {
        this.boss.shutterTimer = this.boss.shutterOpen ? 108 : 60; // 1.8s open / 1.0s closed
      }
    }

    // Animate shutter slide smoothly
    const targetOffset = this.boss.shutterOpen ? 16 : 0;
    if (this.boss.shutterOffset < targetOffset) this.boss.shutterOffset = Math.min(16, this.boss.shutterOffset + 1);
    else if (this.boss.shutterOffset > targetOffset) this.boss.shutterOffset = Math.max(0, this.boss.shutterOffset - 1);

    // Core fires 4 slow plasma orbs in fan while open
    if (this.boss.shutterOpen) {
      this.boss.fireTimer--;
      if (this.boss.fireTimer <= 0) {
        this.boss.fireTimer = this.boss.phase === 1 ? 65 : 48;
        const cy = this.boss.y + 48;
        const angles = [-0.45, -0.15, 0.15, 0.45];
        for (const a of angles) {
          this.spawnEnemyBullet(this.boss.x + 6, cy, -Math.cos(a) * 1.75, Math.sin(a) * 1.75, 5, this.boss.phase === 2 ? 4 : 10);
        }
      }
    }

    // Top & Bottom turrets fire alternately at player
    this.boss.turretTimer--;
    if (this.boss.turretTimer <= 0) {
      this.boss.turretTimer = this.boss.phase === 1 ? 65 : 50;
      this.boss.turretToggle = !this.boss.turretToggle;
      const ty = this.boss.turretToggle ? this.boss.y + 12 : this.boss.y + 84;
      this.fireAimedBullet(this.boss.x + 6, ty, 2.2, 12);
    }

    // Phase 2 Rage: Horizontal Warning Laser every 3.5s (210 frames): 0.7s (42f) telegraph -> 12px beam
    if (this.boss.phase === 2) {
      if (this.boss.laserActiveTimer > 0) {
        this.boss.laserActiveTimer--;
        const hb = this.getPlayerHitbox();
        if (
          this.invulnTimer === 0 &&
          this.aabbOverlap(hb.x, hb.y, hb.w, hb.h, 0, this.boss.laserY - 6, this.boss.x + 8, 12)
        ) {
          this.killPlayer();
          return;
        }
      } else if (this.boss.laserTelegraph > 0) {
        this.boss.laserTelegraph--;
        if (this.boss.laserTelegraph === 0) {
          this.boss.laserActiveTimer = 22;
          this.audio.playSurgeFire(true);
          this.triggerShake(6, 2);
        }
      } else {
        this.boss.laserCooldown--;
        if (this.boss.laserCooldown <= 0) {
          this.boss.laserCooldown = 210;
          this.boss.laserTelegraph = 42; // 0.7s thin line warning
          this.boss.laserY = Math.max(24, Math.min(PLAYFIELD_HEIGHT - 24, this.playerY + 6));
        }
      }
    }

    // Player collision with boss body
    if (this.invulnTimer === 0) {
      const hb = this.getPlayerHitbox();
      if (this.aabbOverlap(hb.x, hb.y, hb.w, hb.h, this.boss.x, this.boss.y, this.boss.w, this.boss.h)) {
        this.killPlayer();
      }
    }
  }

  private fireAimedBullet(x: number, y: number, speed: number, colorIdx: number): void {
    const angle = Math.atan2(this.playerY + 6 - y, this.playerX + 12 - x);
    this.spawnEnemyBullet(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 4, colorIdx);
  }

  private spawnEnemyBullet(x: number, y: number, vx: number, vy: number, size: number, colorIdx: number): void {
    for (const eb of this.enemyBullets) {
      if (!eb.active) {
        eb.active = true;
        eb.x = x;
        eb.y = y;
        eb.vx = vx;
        eb.vy = vy;
        eb.size = size;
        eb.colorIdx = colorIdx;
        eb.age = 0;
        return;
      }
    }
  }

  private updateEnemyBullets(): void {
    const half = 7; // 14x14 Mag-Core
    for (const eb of this.enemyBullets) {
      if (!eb.active) continue;
      eb.age++;
      eb.x += eb.vx;
      eb.y += eb.vy;

      if (eb.x < -12 || eb.x > VIRTUAL_WIDTH + 12 || eb.y < -12 || eb.y > PLAYFIELD_HEIGHT + 12) {
        eb.active = false;
        continue;
      }

      if (
        this.coreState !== 'NONE' &&
        this.aabbOverlap(eb.x, eb.y, eb.size, eb.size, this.coreX - half, this.coreY - half, 14, 14)
      ) {
        eb.active = false;
        this.spawnParticle(eb.x, eb.y, -eb.vx * 0.3, (Math.random() - 0.5) * 2, 8, 10, 1);
        continue;
      }

      if (this.collidesWithTileMap(eb.x, eb.y, eb.size, eb.size, 0)) {
        eb.active = false;
        continue;
      }

      if (this.invulnTimer === 0) {
        const hb = this.getPlayerHitbox();
        if (this.aabbOverlap(hb.x, hb.y, hb.w, hb.h, eb.x, eb.y, eb.size, eb.size)) {
          eb.active = false;
          this.killPlayer();
          return;
        }
      }
    }
  }

  private updateCapsules(): void {
    for (let i = this.capsules.length - 1; i >= 0; i--) {
      const cap = this.capsules[i];
      cap.age++;
      cap.x += cap.vx;
      if (cap.x < -16) {
        this.capsules.splice(i, 1);
        continue;
      }
      if (this.aabbOverlap(this.playerX, this.playerY, 24, 12, cap.x, cap.y, 12, 12)) {
        this.applyCapsule(cap.kind, cap.x, cap.y);
        this.capsules.splice(i, 1);
      }
    }
  }

  private applyCapsule(kind: CapsuleKind, x: number, y: number): void {
    this.audio.playPowerup();
    this.score += 250;
    this.shardsEarned += 1;

    if (kind === 'CORE') {
      if (this.coreState === 'NONE') {
        this.coreState = 'DOCKED_FRONT';
        this.coreLevel = 1;
        this.coreX = this.playerX + 12 + 20;
        this.coreY = this.playerY + 6;
        this.addFloatingText(x, y - 8, 'MAG-CORE ONLINE!', 10);
      } else {
        this.coreLevel = Math.min(3, this.coreLevel + 1);
        this.addFloatingText(x, y - 8, `MAG-CORE LV${this.coreLevel}`, 12);
      }
    } else if (kind === 'R' || kind === 'B' || kind === 'G') {
      if (this.coreState === 'NONE') {
        this.coreState = 'DOCKED_FRONT';
        this.coreLevel = 2;
      } else if (this.weapon === kind || this.coreLevel === 1) {
        this.coreLevel = Math.min(3, this.coreLevel + 1);
      } else {
        this.coreLevel = Math.max(2, this.coreLevel);
      }
      this.weapon = kind;
      const names: Record<'R' | 'B' | 'G', string> = {
        R: 'CYAN-WAVE LV' + this.coreLevel,
        B: 'RICOCHET LV' + this.coreLevel,
        G: 'HELIX LV' + this.coreLevel,
      };
      this.addFloatingText(x - 10, y - 8, names[kind], 10);
    } else if (kind === 'S') {
      this.speedStage = Math.min(3, this.speedStage + 1);
      this.addFloatingText(x, y - 8, `SPEED LV${this.speedStage}`, 12);
    }
    this.emitSnapshot();
  }

  private killPlayer(): void {
    this.audio.playPlayerHit();
    this.triggerShake(14, 4);
    this.damageFlashFrames = 14;
    for (let k = 0; k < 24; k++) {
      this.spawnParticle(
        this.playerX + 12,
        this.playerY + 6,
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 4,
        24 + Math.random() * 14,
        k % 2 === 0 ? 10 : 12,
        2
      );
    }

    this.lives--;
    this.surgeCharge = 0;

    if (this.lives > 0) {
      this.clearActivePools();
      this.pendingSpawns = [];
      this.leftWarnings = [];
      this.invulnTimer = 150;
      if (this.coreLevel > 1) this.coreLevel = 1;
      if (this.coreState === 'DETACHED') this.coreState = 'DOCKED_FRONT';
      if (!this.bossArenaLocked) {
        this.scrollX = this.checkpointScrollX;
        this.enemies = [];
        this.capsules = [];
        this.rebuildTriggersAfterScroll(this.checkpointScrollX);
      } else {
        this.enemies = [];
        this.boss.laserTelegraph = 0;
        this.boss.laserActiveTimer = 0;
        this.boss.laserCooldown = 160;
      }
      this.playerX = 48;
      this.playerY = this.findSafeSpawnY(this.playerX);
      this.addFloatingText(this.playerX, this.playerY - 14, '-1 LIFE!', 4);
      this.addFloatingText(
        this.playerX,
        this.playerY - 6,
        this.checkpointScrollX > 0 ? 'CHECKPOINT RESPAWN' : 'RESPAWN',
        14
      );
      this.emitSnapshot();
    } else {
      this.finalizeGameOver();
    }
  }

  private collidesWithTileMap(x: number, y: number, w: number, h: number, damageDestructible = 0): boolean {
    const worldX1 = x + this.scrollX;
    const worldX2 = x + w + this.scrollX;
    const colStart = Math.floor(worldX1 / TILE_SIZE);
    const colEnd = Math.floor((worldX2 - 0.01) / TILE_SIZE);
    const rowStart = Math.floor(y / TILE_SIZE);
    const rowEnd = Math.floor((y + h - 0.01) / TILE_SIZE);

    let hit = false;
    for (let c = colStart; c <= colEnd; c++) {
      if (c < 0 || c >= LEVEL_COLS) continue;
      for (let r = rowStart; r <= rowEnd; r++) {
        if (r < 0 || r >= GRID_ROWS) continue;
        const tile = this.tileMap[c][r];
        if (tile !== 0) {
          hit = true;
          if (tile === 2 && damageDestructible > 0) {
            const key = c * GRID_ROWS + r;
            const nextHp = (this.destructibleHp.get(key) ?? 1) - damageDestructible;
            if (nextHp <= 0) {
              this.tileMap[c][r] = 0;
              this.destructibleHp.delete(key);
              this.score += 50;
              this.audio.playExplosion(false);
              const screenX = c * TILE_SIZE - this.scrollX + 6;
              const screenY = r * TILE_SIZE + 6;
              for (let k = 0; k < 8; k++) {
                this.spawnParticle(
                  screenX,
                  screenY,
                  (Math.random() - 0.5) * 3,
                  (Math.random() - 0.5) * 3,
                  14,
                  k % 2 === 0 ? 10 : 6,
                  2
                );
              }
            } else {
              this.destructibleHp.set(key, nextHp);
              this.audio.playHit();
            }
          }
        }
      }
    }
    return hit;
  }

  private aabbOverlap(
    ax: number,
    ay: number,
    aw: number,
    ah: number,
    bx: number,
    by: number,
    bw: number,
    bh: number
  ): boolean {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    colorIdx: number,
    size: number
  ): void {
    for (const p of this.particles) {
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.life = life;
        p.maxLife = life;
        p.colorIdx = colorIdx;
        p.size = size;
        return;
      }
    }
  }

  private updateParticles(): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life <= 0) p.active = false;
    }
  }

  private addFloatingText(x: number, y: number, text: string, colorIdx: number): void {
    this.floatingTexts.push({
      x: Math.max(8, Math.min(VIRTUAL_WIDTH - text.length * 4 - 8, x)),
      y: Math.max(12, Math.min(PLAYFIELD_HEIGHT - 16, y)),
      text: text.toUpperCase(),
      colorIdx,
      life: 65,
    });
  }

  private updateFloatingTexts(): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 0.22;
      ft.life--;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private triggerShake(frames: number, intensity: number): void {
    this.shakeFrames = Math.max(this.shakeFrames, frames);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private emitSnapshot(): void {
    this.onSnapshot({
      phase: this.phase,
      score: this.score,
      hiScore: Math.max(this.hiScore, this.score),
      lives: Math.max(0, this.lives),
      sector: this.sector,
      shardsEarned: this.shardsEarned,
      revivesUsed: this.revivesUsed,
      checkpointScrollX: this.checkpointScrollX,
      bossHpRatio: this.boss.active ? Math.max(0, this.boss.hp / this.boss.maxHp) : 0,
      bossActive: this.boss.active,
      coreState: this.coreState,
      coreLevel: this.coreLevel,
      weapon: this.weapon,
      speedStage: this.speedStage,
      overdriveActive: this.overdriveActive,
      surgeRatio: Math.min(1, this.surgeCharge / 60),
    });
  }

  // ==================== RENDERER ====================
  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    ctx.fillStyle = this.c(0);
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    if (this.shakeFrames > 0 && this.phase === 'PLAYING') {
      const sx = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
      const sy = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
      ctx.translate(sx, sy);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIRTUAL_WIDTH, PLAYFIELD_HEIGHT);
    ctx.clip();

    this.renderBackdrop(ctx);
    this.renderTileMap(ctx);
    this.renderCapsules(ctx);
    this.renderEnemies(ctx);
    this.renderBoss(ctx);
    this.renderPlayerBullets(ctx);
    this.renderEnemyBullets(ctx);
    this.renderMagCore(ctx);
    if (this.phase !== 'TITLE') {
      this.renderPlayer(ctx);
    }
    this.renderParticles(ctx);
    this.renderLeftWarnings(ctx);
    this.renderFloatingTexts(ctx);

    if (this.bossWarningTimer > 0 && Math.floor(this.bossWarningTimer / 10) % 2 === 0) {
      ctx.fillStyle = this.c(4);
      ctx.fillRect(0, 82, VIRTUAL_WIDTH, 20);
      ctx.fillStyle = this.c(0);
      ctx.fillRect(0, 84, VIRTUAL_WIDTH, 16);
      this.drawPixelText(ctx, 'WARNING: ANOMALY DETECTED', 94, 89, 12);
    }

    if (this.damageFlashFrames > 0 && Math.floor(this.damageFlashFrames / 2) % 2 === 0) {
      ctx.fillStyle = this.c(4);
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, 3);
      ctx.fillRect(0, PLAYFIELD_HEIGHT - 3, VIRTUAL_WIDTH, 3);
      ctx.fillRect(0, 0, 3, PLAYFIELD_HEIGHT);
      ctx.fillRect(VIRTUAL_WIDTH - 3, 0, 3, PLAYFIELD_HEIGHT);
    }

    ctx.restore();
    ctx.restore();

    this.renderHUD(ctx);
  }

  private renderBackdrop(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = this.c(1);
    for (const p of this.pillarsBg) {
      const x = Math.round(p.x);
      if (p.top) {
        ctx.fillRect(x, 0, 14, p.h);
        ctx.fillRect(x + 4, p.h, 6, 8);
      } else {
        ctx.fillRect(x, PLAYFIELD_HEIGHT - p.h, 14, p.h);
        ctx.fillRect(x + 4, PLAYFIELD_HEIGHT - p.h - 8, 6, 8);
      }
    }

    for (const s of this.starsFar) {
      ctx.fillStyle = this.c(s.colorIdx);
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
    }
    for (const s of this.starsNear) {
      ctx.fillStyle = this.c(s.colorIdx);
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 1);
    }
  }

  private renderTileMap(ctx: CanvasRenderingContext2D): void {
    const startCol = Math.max(0, Math.floor(this.scrollX / TILE_SIZE));
    const endCol = Math.min(LEVEL_COLS - 1, startCol + Math.ceil(VIRTUAL_WIDTH / TILE_SIZE) + 1);

    for (let c = startCol; c <= endCol; c++) {
      const screenX = Math.round(c * TILE_SIZE - this.scrollX);
      for (let r = 0; r < GRID_ROWS; r++) {
        const tile = this.tileMap[c][r];
        if (tile === 0) continue;
        const screenY = r * TILE_SIZE;

        if (tile === 1) {
          ctx.fillStyle = this.c(1);
          ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = this.c(9);
          ctx.fillRect(screenX, screenY, TILE_SIZE, 2);
          ctx.fillRect(screenX, screenY, 2, TILE_SIZE);
          ctx.fillStyle = this.c(2);
          ctx.fillRect(screenX + 3, screenY + 3, 6, 6);
          ctx.fillStyle = this.c(0);
          ctx.fillRect(screenX + TILE_SIZE - 1, screenY, 1, TILE_SIZE);
          ctx.fillRect(screenX, screenY + TILE_SIZE - 1, TILE_SIZE, 1);
        } else {
          ctx.fillStyle = this.c(5);
          ctx.fillRect(screenX + 1, screenY + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.fillStyle = this.c(6);
          ctx.fillRect(screenX + 2, screenY + 2, 4, 4);
          ctx.fillStyle = this.c(10);
          ctx.fillRect(screenX + 4, screenY + 4, 4, 4);
        }
      }
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer / 4) % 2 === 1) {
      return;
    }

    const x = Math.round(this.playerX);
    const y = Math.round(this.playerY);

    let hull = 14;
    let trim = 10;
    let accent = 2;

    if (this.skinId === 'crimson_lance') {
      hull = 4;
      trim = 12;
      accent = 14;
    } else if (this.skinId === 'void_phantom') {
      hull = 6;
      trim = 10;
      accent = 14;
    } else if (this.skinId === 'gold_valkyrie') {
      hull = 12;
      trim = 14;
      accent = 4;
    }

    if (this.skinId === 'void_phantom') {
      ctx.fillStyle = this.c(hull);
      ctx.fillRect(x + 2, y + 4, 16, 4);
      ctx.fillRect(x + 12, y + 1, 12, 2);
      ctx.fillRect(x + 12, y + 9, 12, 2);
      ctx.fillStyle = this.c(trim);
      ctx.fillRect(x, y + 2, 8, 8);
      ctx.fillStyle = this.c(accent);
      ctx.fillRect(x + 10, y + 5, 5, 2);
    } else if (this.skinId === 'crimson_lance') {
      ctx.fillStyle = this.c(hull);
      ctx.fillRect(x + 4, y + 3, 14, 6);
      ctx.fillRect(x + 16, y + 4, 8, 4);
      ctx.fillStyle = this.c(trim);
      ctx.fillRect(x, y + 1, 8, 2);
      ctx.fillRect(x, y + 9, 8, 2);
      ctx.fillStyle = this.c(accent);
      ctx.fillRect(x + 11, y + 5, 6, 2);
    } else {
      ctx.fillStyle = this.c(hull);
      ctx.fillRect(x + 2, y + 4, 16, 4);
      ctx.fillRect(x + 14, y + 2, 10, 2);
      ctx.fillRect(x + 14, y + 8, 10, 2);
      ctx.fillRect(x + 4, y + 1, 6, 3);
      ctx.fillRect(x + 4, y + 8, 6, 3);

      ctx.fillStyle = this.c(trim);
      ctx.fillRect(x + 16, y + 2, 8, 1);
      ctx.fillRect(x + 16, y + 9, 8, 1);
      ctx.fillRect(x + 2, y + 5, 4, 2);

      ctx.fillStyle = this.c(accent);
      ctx.fillRect(x + 11, y + 4, 5, 3);
      ctx.fillStyle = this.c(14);
      ctx.fillRect(x + 12, y + 4, 2, 1);
    }

    const flameLen = 3 + ((this.snapshotTick >> 1) % 3);
    ctx.fillStyle = this.c(this.surgeCharge >= 60 ? 10 : 12);
    ctx.fillRect(x - flameLen, y + 5, flameLen, 2);

    // Fair 10x6 hitbox center indicator pixel
    ctx.fillStyle = this.c(this.surgeCharge >= 60 ? 12 : 4);
    ctx.fillRect(x + 11, y + 5, 2, 2);

    if (this.surgeCharge >= 12) {
      const r = Math.min(7, Math.floor(this.surgeCharge / 9));
      ctx.fillStyle = this.c(this.surgeCharge >= 60 ? 10 : 12);
      ctx.fillRect(x + 23, y + 6 - Math.floor(r / 2), r, r);
    }
  }

  private renderMagCore(ctx: CanvasRenderingContext2D): void {
    if (this.coreState === 'NONE') return;
    const cx = Math.round(this.coreX);
    const cy = Math.round(this.coreY);

    // 14x14 Geometric Hexagonal Plasma Prism
    ctx.fillStyle = this.c(10);
    ctx.fillRect(cx - 7, cy - 3, 14, 6);
    ctx.fillRect(cx - 3, cy - 7, 6, 14);
    ctx.fillStyle = this.c(12);
    ctx.fillRect(cx - 5, cy - 5, 10, 10);
    ctx.fillStyle = this.c(14);
    ctx.fillRect(cx - 2, cy - 2, 4, 4);

    if (this.coreLevel >= 2) {
      ctx.fillStyle = this.c(6);
      ctx.fillRect(cx - 7, cy - 1, 2, 2);
      ctx.fillRect(cx + 5, cy - 1, 2, 2);
    }
    if (this.coreLevel >= 3) {
      ctx.fillStyle = this.c(12);
      ctx.fillRect(cx - 1, cy - 7, 2, 2);
      ctx.fillRect(cx - 1, cy + 5, 2, 2);
    }
  }

  private renderPlayerBullets(ctx: CanvasRenderingContext2D): void {
    for (const b of this.playerBullets) {
      if (!b.active) continue;
      const x = Math.round(b.x);
      const y = Math.round(b.y);
      ctx.fillStyle = this.c(b.colorIdx);
      ctx.fillRect(x, y, b.w, b.h);
      if (b.kind === 'surge2' || b.kind === 'surge1') {
        ctx.fillStyle = this.c(14);
        ctx.fillRect(x + 3, y + 2, Math.max(2, b.w - 5), Math.max(2, b.h - 4));
      }
    }
  }

  private renderEnemyBullets(ctx: CanvasRenderingContext2D): void {
    for (const eb of this.enemyBullets) {
      if (!eb.active) continue;
      const x = Math.round(eb.x);
      const y = Math.round(eb.y);
      ctx.fillStyle = this.c(eb.colorIdx);
      ctx.fillRect(x, y, eb.size, eb.size);
      ctx.fillStyle = this.c(14);
      ctx.fillRect(x + 1, y + 1, Math.max(1, eb.size - 2), Math.max(1, eb.size - 2));
    }
  }

  private renderCapsules(ctx: CanvasRenderingContext2D): void {
    const colorMap: Record<CapsuleKind, number> = {
      CORE: 10,
      R: 4,
      B: 2,
      G: 8,
      S: 12,
    };
    const labelMap: Record<CapsuleKind, string> = {
      CORE: 'C',
      R: 'R',
      B: 'B',
      G: 'G',
      S: 'S',
    };

    for (const cap of this.capsules) {
      const x = Math.round(cap.x);
      const y = Math.round(cap.y);
      ctx.fillStyle = this.c(14);
      ctx.fillRect(x, y, 12, 12);
      ctx.fillStyle = this.c(colorMap[cap.kind]);
      ctx.fillRect(x + 1, y + 1, 10, 10);
      this.drawPixelText(ctx, labelMap[cap.kind], x + 4, y + 4, 14);
    }
  }

  private renderEnemies(ctx: CanvasRenderingContext2D): void {
    for (const e of this.enemies) {
      const x = Math.round(e.x);
      const y = Math.round(e.y);
      const flash = e.hitFlash > 0;

      if (e.kind === 'MITE_SWARM') {
        ctx.fillStyle = this.c(flash ? 14 : 6);
        ctx.fillRect(x + 2, y, 8, 10);
        ctx.fillStyle = this.c(flash ? 14 : 10);
        ctx.fillRect(x, y + 3, 12, 4);
        ctx.fillStyle = this.c(flash ? 14 : 12);
        ctx.fillRect(x + 4, y + 4, 3, 2);
      } else if (e.kind === 'LATTICE_WALKER') {
        ctx.fillStyle = this.c(flash ? 14 : 7);
        ctx.fillRect(x + 2, y, 12, 10);
        ctx.fillStyle = this.c(flash ? 14 : 13);
        ctx.fillRect(x, y + 10, 5, 6);
        ctx.fillRect(x + 11, y + 10, 5, 6);
        ctx.fillStyle = this.c(flash ? 14 : 12);
        ctx.fillRect(x + 4, y + 3, 5, 4);
      } else if (e.kind === 'WALL_TURRET_TOP' || e.kind === 'WALL_TURRET_BOT') {
        ctx.fillStyle = this.c(flash ? 14 : 3);
        ctx.fillRect(x, y, 14, 12);
        ctx.fillStyle = this.c(flash ? 14 : 12);
        ctx.fillRect(x + 4, y + 3, 6, 6);
        ctx.fillStyle = this.c(flash ? 14 : 14);
        ctx.fillRect(x + 2, y + (e.kind === 'WALL_TURRET_TOP' ? 9 : 1), 4, 2);
      } else if (e.kind === 'PRISM_BRUTE') {
        ctx.fillStyle = this.c(flash ? 14 : 5);
        ctx.fillRect(x + 2, y, 20, 24);
        ctx.fillStyle = this.c(flash ? 14 : 13);
        ctx.fillRect(x, y + 5, 24, 14);
        ctx.fillStyle = this.c(flash ? 14 : 4);
        ctx.fillRect(x + 5, y + 8, 7, 8);
        ctx.fillStyle = this.c(12);
        ctx.fillRect(x + 14, y + 9, 5, 6);
      } else if (e.kind === 'BACK_STALKER') {
        ctx.fillStyle = this.c(flash ? 14 : 4);
        ctx.fillRect(x, y + 2, 10, 8);
        ctx.fillRect(x + 8, y + 4, 6, 4);
        ctx.fillStyle = this.c(flash ? 14 : 12);
        ctx.fillRect(x + 4, y, 4, 12);
      } else if (e.kind === 'CARGO_POD') {
        ctx.fillStyle = this.c(flash ? 14 : 11);
        ctx.fillRect(x + 1, y + 1, 14, 12);
        ctx.fillStyle = this.c(flash ? 14 : 4);
        ctx.fillRect(x + 4, y + 3, 8, 8);
        ctx.fillStyle = this.c(12);
        ctx.fillRect(x + 6, y + 5, 4, 4);
      }
    }
  }

  private renderBoss(ctx: CanvasRenderingContext2D): void {
    if (!this.boss.active) return;
    const x = Math.round(this.boss.x);
    const y = Math.round(this.boss.y);
    const flash = this.boss.hitFlash > 0;

    // Phase 2 laser telegraph & 12px blast
    if (this.boss.laserTelegraph > 0 && Math.floor(this.boss.laserTelegraph / 3) % 2 === 0) {
      ctx.fillStyle = this.c(4);
      ctx.fillRect(0, Math.round(this.boss.laserY), x + 8, 1);
    }
    if (this.boss.laserActiveTimer > 0) {
      ctx.fillStyle = this.c(4);
      ctx.fillRect(0, Math.round(this.boss.laserY) - 6, x + 8, 12);
      ctx.fillStyle = this.c(14);
      ctx.fillRect(0, Math.round(this.boss.laserY) - 2, x + 8, 4);
    }

    // 48x96 armored chassis welded to right wall (top, bottom, and rear housing behind the core)
    ctx.fillStyle = this.c(flash ? 14 : 1);
    ctx.fillRect(x, y, 48, 34);
    ctx.fillRect(x, y + 62, 48, 34);
    ctx.fillRect(x + 24, y + 34, 24, 28);
    ctx.fillStyle = this.c(flash ? 14 : 5);
    ctx.fillRect(x + 18, y + 6, 30, 24);
    ctx.fillRect(x + 18, y + 66, 30, 24);
    ctx.fillRect(x + 26, y + 30, 22, 36);

    // Upper & lower turrets
    ctx.fillStyle = this.c(flash ? 14 : 13);
    ctx.fillRect(x, y + 8, 20, 14);
    ctx.fillRect(x, y + 74, 20, 14);
    ctx.fillStyle = this.c(12);
    ctx.fillRect(x + 2, y + 12, 6, 6);
    ctx.fillRect(x + 2, y + 78, 6, 6);

    // Central vulnerable core flush at open front bay
    const coreColor = this.boss.phase === 2 ? 4 : 10;
    ctx.fillStyle = this.c(flash ? 14 : coreColor);
    ctx.fillRect(x + 4, y + 38, 18, 20);
    ctx.fillStyle = this.c(14);
    ctx.fillRect(x + 8, y + 43, 10, 10);

    // 2 vertical armor shutters protecting core
    const shutterTopH = Math.max(0, 14 - this.boss.shutterOffset);
    const shutterBotY = y + 48 + this.boss.shutterOffset;
    const shutterBotH = Math.max(0, 14 - this.boss.shutterOffset);

    ctx.fillStyle = this.c(13);
    if (shutterTopH > 0) {
      ctx.fillRect(x + 1, y + 34, 6, shutterTopH);
    }
    if (shutterBotH > 0) {
      ctx.fillRect(x + 1, shutterBotY, 6, shutterBotH);
    }

    // Boss HP Bar
    const barW = 140;
    const barX = 122;
    ctx.fillStyle = this.c(0);
    ctx.fillRect(barX - 1, 5, barW + 2, 7);
    ctx.fillStyle = this.c(3);
    ctx.fillRect(barX, 6, barW, 5);
    const fillW = Math.max(0, Math.round((this.boss.hp / this.boss.maxHp) * barW));
    ctx.fillStyle = this.c(this.boss.phase === 2 ? 4 : 12);
    ctx.fillRect(barX, 6, fillW, 5);
    this.drawPixelText(ctx, 'CORE-SENTINEL', barX + 42, 0, 14);
  }

  private renderLeftWarnings(ctx: CanvasRenderingContext2D): void {
    for (const w of this.leftWarnings) {
      if (Math.floor(w.timer / 5) % 2 === 0) {
        ctx.fillStyle = this.c(4);
        ctx.fillRect(2, Math.round(w.y) - 2, 9, 11);
        this.drawPixelText(ctx, '!', 5, Math.round(w.y) + 1, 12);
      }
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      ctx.fillStyle = this.c(p.colorIdx);
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    for (const ft of this.floatingTexts) {
      this.drawPixelText(ctx, ft.text, Math.round(ft.x), Math.round(ft.y), ft.colorIdx);
    }
  }

  /**
   * Bottom 24px ZX Spectrum HUD (GDD v2.0 Section 5.1):
   * 1UP 004250   HI 015000   SURGE [||||||....]   POD:FRT  ♥♥♥  SEC-01
   */
  private renderHUD(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = this.c(0);
    ctx.fillRect(0, PLAYFIELD_HEIGHT, VIRTUAL_WIDTH, 24);

    ctx.fillStyle = this.c(10);
    ctx.fillRect(0, PLAYFIELD_HEIGHT, VIRTUAL_WIDTH, 2);

    // Row 1 (y = 197): 1UP, HI, SURGE bar, POD state, Lives, SEC-01
    const scoreStr = String(this.score).padStart(6, '0');
    const hiStr = String(Math.max(this.hiScore, this.score)).padStart(6, '0');

    this.drawPixelText(ctx, `1UP ${scoreStr}`, 6, 197, 14);
    this.drawPixelText(ctx, `HI ${hiStr}`, 56, 197, 12);

    this.drawPixelText(ctx, 'SURGE', 108, 197, 10);
    const segments = 10;
    const filled = Math.floor((this.surgeCharge / 60) * segments);
    const isMax = this.surgeCharge >= 60;
    for (let s = 0; s < segments; s++) {
      const sx = 132 + s * 6;
      ctx.fillStyle = this.c(s < filled ? (isMax ? ((this.snapshotTick >> 2) % 2 === 0 ? 14 : 10) : 12) : 1);
      ctx.fillRect(sx, 197, 5, 5);
    }

    const podCode =
      this.coreState === 'NONE'
        ? 'POD:---'
        : `POD:${this.coreState === 'DOCKED_FRONT' ? 'FRT' : this.coreState === 'DOCKED_REAR' ? 'RER' : 'DET'}`;
    this.drawPixelText(ctx, podCode, 202, 197, 13);

    // Pixel heart icons + numeric lives counter
    const displayLives = Math.min(5, Math.max(0, this.lives));
    for (let i = 0; i < displayLives; i++) {
      const hx = 242 + i * 8;
      const hy = 197;
      ctx.fillStyle = this.c(4);
      ctx.fillRect(hx + 1, hy, 2, 1);
      ctx.fillRect(hx + 4, hy, 2, 1);
      ctx.fillRect(hx, hy + 1, 7, 2);
      ctx.fillRect(hx + 1, hy + 3, 5, 1);
      ctx.fillRect(hx + 2, hy + 4, 3, 1);
      ctx.fillRect(hx + 3, hy + 5, 1, 1);
    }
    this.drawPixelText(ctx, `X${Math.max(0, this.lives)}`, 286, 197, 14);

    const secStr = `SEC-${String(this.sector).padStart(2, '0')}`;
    this.drawPixelText(ctx, secStr, 344, 197, 10);

    // Row 2 (y = 207): Tactical sub-readout (Core Lv, Weapon, Speed, Shards)
    this.drawPixelText(ctx, `CORE:LV${this.coreState === 'NONE' ? 0 : this.coreLevel}`, 6, 207, 9);
    this.drawPixelText(ctx, `WPN:${this.weapon}`, 58, 207, 12);
    this.drawPixelText(ctx, `SPD:${this.speedStage}`, 108, 207, 8);
    this.drawPixelText(ctx, `SHARDS:${this.shardsEarned}`, 152, 207, 11);
    if (this.checkpointScrollX > 0) {
      this.drawPixelText(ctx, 'CP:OK', 222, 207, 8);
    }
  }

  private drawPixelText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    colorIdx: number
  ): void {
    ctx.fillStyle = this.c(colorIdx);
    let cursorX = Math.round(x);
    const startY = Math.round(y);
    const upper = text.toUpperCase();

    for (let i = 0; i < upper.length; i++) {
      const glyph = PIXEL_FONT[upper[i]] ?? PIXEL_FONT[' '];
      for (let row = 0; row < 5; row++) {
        const line = glyph[row];
        for (let col = 0; col < 3; col++) {
          if (line[col] === '1') {
            ctx.fillRect(cursorX + col, startY + row, 1, 1);
          }
        }
      }
      cursorX += 4;
    }
  }
}
