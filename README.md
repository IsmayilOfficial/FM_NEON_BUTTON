# Neon Pulse

A reflex and rhythm arcade game starring the classic glowing CSS neon button—built with HTML5 Canvas, synthesized Web Audio, and zero frontend frameworks.

<p align="center">
  <img src="docs/gameplay.gif" alt="Neon Pulse gameplay preview cycling from the original neon button through active phases" width="680">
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
| <img src="docs/icons/html5.svg" alt="HTML5" width="22" height="22"> | **HTML5** | Semantic game shell, HUD, title/pause/game-over overlays, and accessible controls |
| <img src="docs/icons/css3.svg" alt="CSS3" width="22" height="22"> | **CSS3** | Signature neon glow, `::before` 3D perspective floor reflection, phase palette shifts, and screen-shake animations |
| <img src="docs/icons/javascript.svg" alt="JavaScript" width="22" height="22"> | **JavaScript (ES Modules)** | 60fps `requestAnimationFrame` loop, state machine, phase progression, decoy logic, and `localStorage` persistence |
| <img src="docs/icons/canvas.svg" alt="Canvas 2D" width="22" height="22"> | **HTML5 Canvas 2D** | DPR-scaled shrinking timing frame, shockwave rings, spark bursts, and ambient floating motes |
| <img src="docs/icons/webaudio.svg" alt="Web Audio API" width="22" height="22"> | **Web Audio API** | Procedural pentatonic synth chimes, bass hits, phase-up arpeggios, and electric miss crackles (no external audio files) |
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
   The single button briefly evolved into a dark-studio editor where players could tweak neon colors, glow intensity, floor reflection, fonts, hover/click animations, and ambient flicker, save presets in `localStorage`, and export copyable HTML/CSS and Tailwind snippets.

4. **Transformation — Neon Pulse Arcade Game**  
   Instead of leaving the button as a passive UI widget, the entire experience was reimagined as a fast-paced reflex-and-rhythm game where **the original glowing neon button is the core game piece**. The classic plum/green aesthetic and perspective floor reflection remain front and center, now paired with shrinking timing rings, 5 escalating phases, golden `2X` bonus beats, cracked decoy tubes, particle bursts, and synthesized Web Audio feedback.

---

## Screenshots

| Original Button (`FM_NEON_BUTTON`) | Title Screen (`Neon Pulse`) |
| :---: | :---: |
| <img src="docs/screenshots/original.png" alt="Original glowing green neon button" width="420"> | <img src="docs/screenshots/title.jpg" alt="Neon Pulse title screen with difficulty selector" width="420"> |

| Phase 1 · Classic Neon | Phase 4 · Faulty Signals (Decoy Tubes) |
| :---: | :---: |
| <img src="docs/screenshots/phase1.jpg" alt="Active gameplay in Phase 1 with shrinking timing ring and particles" width="420"> | <img src="docs/screenshots/phase4.jpg" alt="High-intensity Phase 4 magenta stage with cracked decoy WAIT button" width="420"> |

---

## Gameplay Video

<video src="docs/gameplay.mp4" controls width="720">
  Your Markdown viewer does not support inline video. <a href="docs/gameplay.mp4">Download or open docs/gameplay.mp4</a>.
</video>

> **Preview note:** Inline `<video>` playback depends on your Markdown viewer; GitHub and most editors also display the animated [`docs/gameplay.gif`](docs/gameplay.gif) at the top of this README, and [`docs/gameplay.mp4`](docs/gameplay.mp4) includes the full 1280×720 H.264 showcase with a synthesized pulse track.

---

## How to Play

- **Controls:** Click/tap the glowing button (or anywhere in the arena), or press **`Space` / `Enter`**.
- **Goal:** Hit the button right as the shrinking neon frame locks onto its border.
  - **Perfect:** Huge spark burst, harmonic chime, bonus points, and streak growth.
  - **Good (Early / Late):** Keeps your combo alive.
  - **Too Early / Missed / Fault Tube:** Costs 1 of 3 glass fuses and resets your combo.
- **Shortcuts:** `P` or `Esc` to pause · `M` to mute/unmute audio.
- **Difficulty Modes:** `Chill`, `Arcade`, and `Overdrive` — each tracks its own high score in browser storage.

### Escalating Phases

| Phase | Name | Color Theme | Twist |
| :---: | :--- | :--- | :--- |
| **1** | Classic Neon | `#14ff62` on `#32202b` | Centered original button — learn the lock-in timing |
| **2** | Drifting Tube | `#00f0ff` on `#0b1220` | Target glides to a new arena position after every hit |
| **3** | Solar Surge | `#ffaa00` on `#221810` | Faster rings and golden `2X!` bonus beats |
| **4** | Faulty Signals | `#ff1493` on `#231020` | Cracked crimson decoy tubes (`WAIT` / `SKIP`) — leave them alone for `+100` dodge points |
| **5** | Overdrive | Shifting spectrum | High-speed rush with rotating neon gas colors and peak multipliers |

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
├── index.html          # Game shell, HUD, and overlays
├── style.css           # Neon button glow, floor reflection, and phase styling
├── game.js             # 60fps loop, state machine, phases, particles, and scoring
├── audio.js            # Web Audio API synthesized sound engine
├── server.js           # Express static server (port 3000)
├── package.json        # Scripts and Express dependency
├── docs/
│   ├── gameplay.mp4    # 720p H.264 gameplay showcase video with synth audio
│   ├── gameplay.gif    # Animated gameplay preview for inline README display
│   ├── icons/          # Local SVG icons for languages and technologies
│   └── screenshots/    # Original, title, and gameplay phase screenshots
└── pic1.png            # Original FM_NEON_BUTTON preview image
```
