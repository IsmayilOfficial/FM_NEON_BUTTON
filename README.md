# Neon Pulse

A reflex and rhythm arcade game starring the classic glowing CSS neon button—built with HTML5 Canvas, a live beat-synced synthwave Web Audio engine, reactive neon floor grid & equalizer, and zero frontend frameworks.

<p align="center">
  <img src="docs/gameplay.gif" alt="Neon Pulse gameplay preview cycling from the original button through 1-2-3 chains and Boss Overload" width="680">
</p>

<p align="center">
  <a href="docs/gameplay.mp4"><strong>Watch full HD gameplay video (MP4 with synth audio)</strong></a>
</p>

---

## Languages & Technologies Used

<p align="left">
  <img src="docs/icons/html5.svg" alt="HTML5" width="44" height="44" title="HTML5">
  <img src="docs/icons/css3.svg" alt="CSS3" width="44" height="44" title="CSS3">
  <img src="docs/icons/javascript.svg" alt="JavaScript (ES Modules)" width="44" height="44" title="JavaScript (ES Modules)">
  <img src="docs/icons/canvas.svg" alt="HTML5 Canvas 2D" width="44" height="44" title="HTML5 Canvas 2D">
  <img src="docs/icons/webaudio.svg" alt="Web Audio API" width="44" height="44" title="Web Audio API">
  <img src="docs/icons/nodejs.svg" alt="Node.js" width="44" height="44" title="Node.js">
  <img src="docs/icons/express.svg" alt="Express" width="44" height="44" title="Express">
</p>

| Icon | Technology | Role in the Project |
| :--- | :--- | :--- |
| <img src="docs/icons/html5.svg" alt="HTML5" width="22" height="22"> | **HTML5** | Semantic game shell, HUD, Boss bar, Skin Locker, Audio Studio, and Top 10 Leaderboard modals |
| <img src="docs/icons/css3.svg" alt="CSS3" width="22" height="22"> | **CSS3** | Signature neon glow, `::before` 3D floor reflection, 7 unlockable skin styles, and responsive layouts |
| <img src="docs/icons/javascript.svg" alt="JavaScript" width="22" height="22"> | **JavaScript (ES Modules)** | 60fps loop, 3 modes, `1-2-3` chain sequences, Boss Overload wave, power-ups, and `localStorage` persistence |
| <img src="docs/icons/canvas.svg" alt="Canvas 2D" width="22" height="22"> | **HTML5 Canvas 2D** | Perspective scrolling floor grid, live horizon audio equalizer, chain connector beams, timing rings, and sparks |
| <img src="docs/icons/webaudio.svg" alt="Web Audio API" width="22" height="22"> | **Web Audio API** | 3 selectable synthwave backing tracks (`Outrun`, `Midnight`, `Hyperdrive`), `AnalyserNode` EQ data, volume sliders, and procedural SFX |
| <img src="docs/icons/nodejs.svg" alt="Node.js" width="22" height="22"> | **Node.js (v22)** | Runtime environment for serving the game locally and in production |
| <img src="docs/icons/express.svg" alt="Express" width="22" height="22"> | **Express** | Lightweight static server binding explicitly to `0.0.0.0:3000` with explicit asset routing |

---

## History of the Game

Neon Pulse grew directly out of a single-button CSS experiment imported from [`IsmayilOfficial/FM_NEON_BUTTON`](https://github.com/IsmayilOfficial/FM_NEON_BUTTON):

1. **Origin — The Single Neon Button (`FM_NEON_BUTTON`)**  
   A minimal 2-file HTML/CSS showcase rendering one glowing green `Neon` link (`hsl(500 100% 54%)`, wrapping to `#14ff62`) on a deep plum backdrop (`#32202b`) with a blurred `::before` perspective floor reflection and a full illumination hover fill.

2. **Migration — Node.js & Express Runtime**  
   The static demo was wrapped in a lightweight ES-module Express server (`server.js`) so it runs reliably on port `3000` with proper HTML metadata and explicit asset routes.

3. **Studio Phase — Neon Button Customizer & Code Generator**  
   The button briefly evolved into a dark-studio editor where users could tweak colors, glow intensity, floor reflection, typography, hover/click animations, and ambient flicker, save presets in `localStorage`, and export HTML/CSS and Tailwind snippets.

4. **Arcade Conversion — Neon Pulse v1**  
   Reimagined as a 60fps reflex-and-rhythm game starring the original glowing neon button, shrinking timing rings, 5 escalating phases, decoy tubes, spark bursts, and synthesized Web Audio sound effects.

5. **Arcade Expansion — Modes, Skins, Leaderboard & Synthwave**  
   Added **Classic**, **Zen**, and **Time Attack** modes, **Double-Tap (`2× TAP`)** chords, **Hold-Charge (`HOLD`)** beats, collectible **Slow-Mo**, **Shield**, and **Fever** power-ups (`3X` Fever Mode), 7 unlockable button skins in the **Skin Locker**, and a local **Top 10 Leaderboard** with 3-letter player initials.

6. **Boss Overload & Reactive Arena (Current)**  
   Introduced multi-button **`1 → 2 → 3` Chain Sequences** with dashed canvas connector beams, the **Boss Overload** finale encounter with a live Boss HP bar and escalating victory loops, a **perspective neon floor grid** paired with a **real-time `AnalyserNode` horizon equalizer**, and an **Audio Studio** featuring Music/SFX volume sliders and 3 selectable synthwave music styles (`Outrun`, `Midnight`, `Hyperdrive`).

---

## Screenshots

| Original Button (`FM_NEON_BUTTON`) | Title Screen (`Neon Pulse`) |
| :---: | :---: |
| <img src="docs/screenshots/original.png" alt="Original glowing green neon button" width="420"> | <img src="docs/screenshots/title.jpg" alt="Neon Pulse title screen" width="420"> |

| Phase 1 · Classic Neon | Phase 3 · `1 → 2 → 3` Chain Sequence |
| :---: | :---: |
| <img src="docs/screenshots/phase1.jpg" alt="Active gameplay in Phase 1 with shrinking timing ring" width="420"> | <img src="docs/screenshots/chain_sequence.jpg" alt="Three connected neon chain buttons with reactive floor grid and equalizer" width="420"> |

| Phase 4 · Faulty Signals (Decoy Tubes) | Phase 5 · Boss Overload Finale |
| :---: | :---: |
| <img src="docs/screenshots/phase4.jpg" alt="Phase 4 magenta stage with cracked decoy WAIT button" width="420"> | <img src="docs/screenshots/boss_overload.jpg" alt="Boss Overload Lv.1 finale with health bar, shield, shockwave sparks, and equalizer" width="420"> |

---

## Gameplay Video

<video src="docs/gameplay.mp4" controls width="720">
  Your Markdown viewer does not support inline video. <a href="docs/gameplay.mp4">Download or open docs/gameplay.mp4</a>.
</video>

> **Preview note:** GitHub and most editors also display the animated [`docs/gameplay.gif`](docs/gameplay.gif) at the top of this README, while [`docs/gameplay.mp4`](docs/gameplay.mp4) plays the full 1280×720 H.264 showcase with a synthesized synthwave pulse track.

---

## How to Play

- **Modes:** `Classic` (3 fuses + Boss Overload), `Zen` (endless flow), and `Time Attack` (60-second sprint).
- **Difficulties:** `Chill`, `Arcade`, and `Overdrive` — each tracks its own best score and qualifies for the **Top 10 Leaderboard**.
- **Beat Types:**
  - **Single (`TAP` / `HIT` / `SYNC`):** Tap, click, or press `Space` / `Enter` as the closing ring locks onto the button.
  - **Golden (`2X!`):** Double points!
  - **Double-Tap (`2× TAP`):** Hit twice in rhythm (`○ ○` → `● ○` → `● ●`).
  - **Hold-Charge (`HOLD`):** Press and hold until the charge bar fills for `MAX CHARGE`.
  - **Chain Sequence (`1 → 2 → 3`):** Tap the connected nodes in order (or press keys `1`, `2`, `3` / `Space`).
  - **Decoy (`FAULT` / `STOP` / `NO!`):** Cracked red dashed tubes — ignore them for `+100` dodge points.
- **Power-Ups:** Tap floating tokens (or press `F` / `Shift`) for **Slow-Mo** (`6.5s`), **Shield** (absorbs next miss or restores a fuse), and **Fever+** (`+48%` toward `3X` Fever Mode).
- **Shortcuts:** `P` / `Esc` pause · `N` mute music · `M` mute SFX · `1`/`2`/`3` chain nodes · `F`/`Shift` collect power-up.

### Escalating Phases

| Phase | Name | Color Theme | Highlights |
| :---: | :--- | :--- | :--- |
| **1** | Classic Neon | `#14ff62` on `#32202b` | Centered original button — learn the lock-in timing |
| **2** | Drifting Tube | `#00f0ff` on `#0b1220` | Moving targets, `2× TAP` chords, and `HOLD` beams |
| **3** | Solar Surge | `#ffaa00` on `#221810` | `1 → 2 → 3` chain sequences and golden `2X!` beats |
| **4** | Faulty Signals | `#ff1493` on `#231020` | Cracked crimson decoy tubes alongside faster pulses |
| **5** | Boss Overload | `#ff3b5c` on `#1e0b14` | Full Boss HP encounter — defeat for `+1,500+`, restored fuse, and next escalating loop |

### Audio Studio & Unlockable Skins

- **Synthwave Tracks:** Switch anytime between **Outrun**, **Midnight**, and **Hyperdrive** with independent **Music** and **SFX** volume sliders (plus live track preview on the Title screen).
- **Skin Locker:** Unlock 7 custom neon tube styles (`Classic Tube`, `Chrome Capsule`, `Cyber Bevel`, `Prism Glass`, `Retro Marquee`, `Laser Wire`, `Starlight Prism`) through score, combo, perfect, Time Attack, and Fever milestones.

---

## Running Locally

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser.

To syntax-check all JavaScript modules:

```bash
npm run lint
```

---

## Project Structure

```text
.
├── index.html          # Game shell, HUD, Boss bar, and modals
├── style.css           # Neon glow, 7 skin styles, chain nodes, and responsive UI
├── game.js             # 60fps loop, modes, chains, Boss Overload, floor grid & EQ
├── audio.js            # 3 synthwave tracks, AnalyserNode EQ, volume sliders, SFX
├── skins.js            # 7 unlockable neon button styles and milestone rules
├── storage.js          # localStorage stats, Top 10 leaderboard, skins, and prefs
├── server.js           # Express static server (port 3000)
├── package.json        # Scripts and Express dependency
├── docs/
│   ├── gameplay.mp4    # 720p H.264 showcase video with synthwave audio
│   ├── gameplay.gif    # Animated gameplay preview for inline README display
│   ├── icons/          # Local SVG icons for languages and technologies
│   └── screenshots/    # Original, title, phase, chain, and Boss Overload screenshots
└── pic1.png            # Original FM_NEON_BUTTON preview image
```
