# VOID LANCE — 8-Bit Tactical Shmup

![VOID LANCE Cover](./src/assets/images/void_lance_cover_1796062583658.jpg)

**VOID LANCE** is an original 8-bit horizontal tactical shoot 'em up built in an authentic `384×216` 15-color ZX Spectrum aesthetic with 100% procedural WebAudio synthesis, zero-inertia arcade controls, a detachable **Mag-Core** plasma prism drone (`DOCKED_FRONT`, `DOCKED_REAR`, `DETACHED`), a chargeable **Plasma Surge** rail beam, and built-in **English / Russian** localization.

---

## Gameplay & Features

- **Tactical Mag-Core Drone (`POD`)**:
  - **Docked Front**: Shields your ship against weak projectiles and crushes smaller enemies on contact.
  - **Docked Rear**: Covers your rear flank against ambushes.
  - **Detached**: Floats autonomously, firing homing/directional support shots while you reposition.
- **Plasma Surge Rail Beam**: Tap Fire for rapid pulse shots, or hold Fire to charge a piercing **Lv.1** (`0.4s`) or **MAX Lv.2** (`1.0s`) rail blast.
- **Weapon Modules & Upgrades**:
  - `[R]` **Cyan-Wave** — wide piercing crescent arcs
  - `[B]` **Ricochet** — ±45° rebounding corridor lasers
  - `[G]` **Helix** — twin oscillating wave beams
  - `[S]` **Thrusters** — up to 3 speed stages (`110` → `185 px/s`)
- **Authentic Retro Tech**:
  - Fixed-timestep Canvas 2D engine (`384×216`, `60 FPS`, object pooling)
  - Optional CRT scanlines, 4 unlockable Hangar ship frames, and 4 color palettes (`Spectrum`, `Green Phosphor`, `Amber`, `Pocket Olive`)
  - 100% procedural WebAudio synth soundtrack & SFX (independent Music / SFX toggles)
  - **Normal** and **Easy** difficulty modes
  - Auto-detected **EN / RU** localization based on `navigator.language`, with manual toggle in the header & Settings

---

## Controls

| Action | Keyboard | Gamepad | Mobile Touch |
| :--- | :--- | :--- | :--- |
| **Move** | `WASD` / `Arrow Keys` | D-Pad / Left Stick | Floating Left Thumbstick |
| **Fire / Charge Plasma Surge** | `Space` / `Z` / `J` (Hold to charge) | `A` / `X` / `RB` | `FIRE` / `SURGE` Button |
| **Deploy / Recall Mag-Core (`POD`)** | `X` / `K` / `Shift` | `B` / `Y` / `LB` | `POD` Button |
| **Pause** | `P` / `Esc` | `Start` | Top-left `II` Button |

---

## Local Development & Build

```bash
# Install dependencies
npm install

# Run local development server (port 3000)
npm run dev

# Build production bundle into dist/
npm run build
```

---

## Publishing on itch.io

1. Run `npm run build` to generate the production bundle in `dist/`.
2. Compress the **contents inside `dist/`** into a `.zip` file so that `index.html` sits at the root of the archive (`base: './'` is already configured in `vite.config.ts` for itch.io iframe subpaths).
3. Upload the `.zip` and set **Kind of project** to **HTML**.
4. Recommended **Embed Options** on itch.io:
   - **Viewport dimensions:** `1280 × 720` (or `960 × 540`, `16:9`)
   - **Frame options:** Enable **Mobile friendly** and **Fullscreen button**
   - **Cover image:** Use `src/assets/images/void_lance_cover_1796062583658.jpg` (`4:3`, ideal for itch.io's `630×500` cover slot)

### Ready-to-Use itch.io Store Copy

- **Genre:** Shooter
- **Tags:** `shmup`, `shoot-em-up`, `retro`, `zx-spectrum`, `8-bit`, `pixel-art`, `arcade`, `space`, `boss-battle`, `html5`
- **Short Description / Tagline:**
  > Tactical 8-bit horizontal shmup in a 15-color ZX Spectrum aesthetic. Dock your Mag-Core drone, charge the Plasma Surge beam, and crush The Lattice!
- **Store Description:**
  ```markdown
  **VOID LANCE** is an original 8-bit horizontal tactical shoot 'em up built in an authentic 384×216 ZX Spectrum 15-color palette with procedural WebAudio synthesis.

  Humanity deploys the experimental **Lancer-01** interceptor into an orbital elevator sector seized by **The Lattice** — a self-replicating silicon swarm. Master wave timing, tight corridors, and the detachable **Mag-Core** plasma prism to breach the reactor and defeat the **Core-Sentinel**.

  ### Key Features
  - **Tactical Mag-Core Drone (`POD`)**: Dock it in front to absorb enemy fire and ram foes, dock it behind to guard your six, or launch it autonomously.
  - **Plasma Surge Rail Beam**: Hold Fire to charge a piercing Lv.1 (0.4s) or MAX Lv.2 (1.0s) blast that tears through enemy squads and crystal barriers.
  - **3 Weapon Modules + Speed Upgrades**: Collect `[R]` Cyan-Wave, `[B]` Ricochet (±45° wall bounce), `[G]` Helix, and `[S]` Thruster boosts.
  - **Authentic 8-Bit Tech**: Crisp 384×216 pixelated rendering, optional CRT scanlines, 4 unlockable palettes & ship frames in the Hangar, and 100% procedural WebAudio synth music & SFX.
  - **Play Anywhere**: Zero-inertia controls for Keyboard, Gamepad, and Mobile Touch. Supports English & Russian languages.
  ```

---

## Project Structure

- `src/game/voidLanceEngine.ts` — Canvas 2D engine (`384×216`, `FIXED_DT = 1000/60`, object pooling, enemies, boss AI)
- `src/game/voidLanceAudio.ts` — Procedural WebAudio API synth & chiptune soundtrack
- `src/game/monetization.ts` — Isolated `MonetizationSDK` adapter & `localStorage` persistence
- `src/game/i18n.ts` — Bilingual localization dictionary (`EN / RU`)
- `src/App.tsx` — React arcade shell, Hangar, Settings, and Mobile Touch HUD
- `src/assets/images/void_lance_cover_1796062583658.jpg` — Official cover illustration

---

## IP & Copyright Notice

**VOID LANCE** is an original work inspired by classic 1980s horizontal tactical shooters. All ships (`Lancer-01`), drone hardware (`Mag-Core`), weapons (`Plasma Surge`), factions (`The Lattice`), bosses (`Core-Sentinel`), pixel art, level layouts, and procedural audio are original creations.
