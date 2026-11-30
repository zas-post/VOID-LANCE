# VOID LANCE — 8-Bit Tactical Shmup

Горизонтальный тактический скролл-шутер в 15-цветной эстетике ZX Spectrum с процедурным звуком WebAudio API, спутником **Mag-Core** (3 состояния: `DOCKED_FRONT`, `DOCKED_REAR`, `DETACHED`), импульсным зарядом **Plasma Surge**, мобильным мультитач-управлением и изолированным адаптером `MonetizationSDK`.

## Управление

- **Движение (без инерции):** `WASD` / `Стрелки` / Геймпад / Виртуальный стик слева (Touch)
- **Огонь / Plasma Surge:** `Space` / `Z` / `J` (удержание 0.4с = Surge Lv.1, ≥1.0с = Surge Lv.2)
- **Спутник Mag-Core:** `X` / `K` / `Shift` / кнопка `POD`
- **Пауза:** `P` / `Esc`

## Публикация на itch.io

1. Установите зависимости и соберите продакшн-бандл:
   ```bash
   npm install
   npm run build
   ```
2. Архив для itch.io (`Kind of project: HTML`):
   - Запакуйте **содержимое папки `dist/`** в `.zip` (`index.html` должен лежать в корне архива). Конфигурация `base: './'` в `vite.config.ts` уже настроена для корректной работы на поддоменах/подпутях itch.io.
   - Рекомендуемый размер viewport в настройках страницы itch.io: `960 × 540` или `1280 × 720` (`16:9`), включить **Mobile friendly** и **Fullscreen button**.
3. Альтернативный однофайловый вариант:
   - Можно загрузить напрямую `public/void-lance-standalone.html`, переименовав его в `index.html` внутри `.zip` (нулевая зависимость от сборки).

## Структура для Git

- `src/game/voidLanceEngine.ts` — чистый движок Canvas 2D (`384×216`, `FIXED_DT = 1000/60`, Object Pooling)
- `src/game/voidLanceAudio.ts` — процедурный синтезатор WebAudio API
- `src/game/monetization.ts` — изолированный фасад `MonetizationSDK` и `localStorage`
- `src/game/i18n.ts` — двуязычная локализация (`EN / RU`) с автоопределением по языку браузера
- `src/App.tsx` — UI-оболочка, Hangar/Skins, Settings и мобильный Touch-интерфейс
- `public/void-lance-standalone.html` — автономная однофайловая версия

---

## Готовое описание для карточки на itch.io

### Настройки страницы itch.io (Embed Options)
- **Kind of project:** HTML
- **Viewport dimensions:** `1280 × 720` (или `960 × 540`, 16:9)
- **Frame options:** включить **Mobile friendly**, **Fullscreen button** и **Automatically start on page load** (по желанию)
- **Genre:** Shooter
- **Tags:** `shmup`, `shoot-em-up`, `retro`, `zx-spectrum`, `8-bit`, `pixel-art`, `arcade`, `space`, `boss-battle`, `html5`

### English Card Copy (рекомендуется для основной аудитории itch.io)

- **Tagline / Short description:**
  > Tactical 8-bit horizontal shmup in a 15-color ZX Spectrum aesthetic. Dock your Mag-Core drone, charge the Plasma Surge beam, and crush The Lattice!

- **Full Description:**
  ```markdown
  **VOID LANCE** is an original 8-bit horizontal tactical shoot 'em up built in an authentic 384×216 ZX Spectrum 15-color palette with procedural WebAudio synthesis.

  Humanity deploys the experimental **Lancer-01** interceptor into an orbital elevator sector seized by **The Lattice** — a self-replicating silicon swarm. Master wave timing, tight corridors, and the detachable **Mag-Core** plasma prism to breach the reactor and defeat the **Core-Sentinel**.

  ### Key Features
  - **Tactical Mag-Core Drone (`POD`)**: Dock it in front to absorb enemy fire and ram foes, dock it behind to guard your six, or launch it autonomously with homing/directional fire.
  - **Plasma Surge Rail Beam**: Hold Fire to charge a piercing Lv.1 (0.4s) or MAX Lv.2 (1.0s) blast that tears through enemy squads and crystal barriers.
  - **3 Weapon Modules + Speed Upgrades**: Collect `[R]` Cyan-Wave, `[B]` Ricochet (±45° wall bounce), `[G]` Helix, and `[S]` Thruster boosts.
  - **Authentic 8-Bit Tech**: Crisp 384×216 pixelated rendering, optional CRT scanlines, 4 unlockable palettes & ship frames in the Hangar, and 100% procedural WebAudio synth music & SFX.
  - **Play Anywhere**: Zero-inertia controls for Keyboard, Gamepad, and Mobile Touch (virtual thumbstick + POD/FIRE buttons). Auto-detects EN / RU language.

  ### Controls
  - **Move:** `WASD` / `Arrow Keys` / Gamepad / Left Touch Stick
  - **Fire / Charge Plasma Surge:** `Space` / `Z` / `J` (Hold to charge)
  - **Deploy / Recall Mag-Core (`POD`):** `X` / `K` / `Shift`
  - **Pause:** `P` / `Esc`
  ```

### Русское описание (для локальных площадок или дубляжа)
> **VOID LANCE** — тактический 8-битный горизонтальный скролл-шутер в 15-цветной эстетике ZX Spectrum. Стыкуйте гексагональный дрон **Mag-Core** спереди, сзади или отправляйте в автономный бой, накапливайте пробивной луч **Plasma Surge** удержанием огня и прорвитесь к реакторному стражу **Core-Sentinel**. Поддержка клавиатуры, геймпада и мобильного управления, 2 уровня сложности, ангар со скинами и палитрами, английский и русский языки.

