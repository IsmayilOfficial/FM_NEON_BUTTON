import { sound } from './audio.js';

const STATS_KEY = 'neon-pulse:stats:v1';

const DIFFICULTIES = {
  chill: {
    label: 'Chill',
    baseDuration: 2.05,
    minDuration: 1.05,
    perfectWindow: 0.145,
    goodWindow: 0.28,
    scoreMult: 0.85
  },
  arcade: {
    label: 'Arcade',
    baseDuration: 1.68,
    minDuration: 0.82,
    perfectWindow: 0.115,
    goodWindow: 0.23,
    scoreMult: 1
  },
  overdrive: {
    label: 'Overdrive',
    baseDuration: 1.32,
    minDuration: 0.68,
    perfectWindow: 0.095,
    goodWindow: 0.19,
    scoreMult: 1.4
  }
};

const PHASES = [
  { id: 1, name: 'Classic Neon', minHits: 0, neon: '#14ff62', rgb: '20, 255, 98', bg: '#32202b', move: false, decoys: false, speedFactor: 1.0 },
  { id: 2, name: 'Drifting Tube', minHits: 6, neon: '#00f0ff', rgb: '0, 240, 255', bg: '#0b1220', move: true, decoys: false, speedFactor: 0.92 },
  { id: 3, name: 'Solar Surge', minHits: 14, neon: '#ffaa00', rgb: '255, 170, 0', bg: '#221810', move: true, decoys: false, speedFactor: 0.83 },
  { id: 4, name: 'Faulty Signals', minHits: 24, neon: '#ff1493', rgb: '255, 20, 147', bg: '#231020', move: true, decoys: true, speedFactor: 0.76 },
  { id: 5, name: 'Overdrive', minHits: 36, neon: '#b4ff00', rgb: '180, 255, 0', bg: '#131a0d', move: true, decoys: true, speedFactor: 0.68 }
];

const OVERDRIVE_COLORS = [
  { neon: '#b4ff00', rgb: '180, 255, 0' },
  { neon: '#00f0ff', rgb: '0, 240, 255' },
  { neon: '#ff1493', rgb: '255, 20, 147' },
  { neon: '#ffaa00', rgb: '255, 170, 0' },
  { neon: '#14ff62', rgb: '20, 255, 98' }
];

const TARGET_LABELS = ['TAP', 'HIT', 'SYNC', 'PULSE', 'LOCK', 'NEON'];
const DECOY_LABELS = ['WAIT', 'SKIP', 'HOLD', 'FAULT'];

const el = {
  shell: document.getElementById('game-shell'),
  canvas: document.getElementById('fx-canvas'),
  hud: document.getElementById('hud'),
  hudScore: document.getElementById('hud-score'),
  hudBest: document.getElementById('hud-best'),
  hudCombo: document.getElementById('hud-combo'),
  hudPhase: document.getElementById('hud-phase'),
  hudFuses: document.getElementById('hud-fuses'),
  hudLivesText: document.getElementById('hud-lives-text'),
  arena: document.getElementById('arena'),
  targetBtn: document.getElementById('target-button'),
  decoyBtn: document.getElementById('decoy-button'),
  popups: document.getElementById('popups'),
  phaseBanner: document.getElementById('phase-banner'),
  screenTitle: document.getElementById('screen-title'),
  screenPause: document.getElementById('screen-pause'),
  screenGameover: document.getElementById('screen-gameover'),
  titleBest: document.getElementById('title-best'),
  titleCombo: document.getElementById('title-combo'),
  titlePlayed: document.getElementById('title-played'),
  btnStart: document.getElementById('btn-start'),
  btnHeroPlay: document.getElementById('btn-hero-play'),
  btnTitleMute: document.getElementById('btn-title-mute'),
  btnMute: document.getElementById('btn-mute'),
  iconSoundOn: document.getElementById('icon-sound-on'),
  iconSoundOff: document.getElementById('icon-sound-off'),
  btnPause: document.getElementById('btn-pause'),
  btnResume: document.getElementById('btn-resume'),
  btnPauseRestart: document.getElementById('btn-pause-restart'),
  btnPauseMenu: document.getElementById('btn-pause-menu'),
  btnPlayAgain: document.getElementById('btn-play-again'),
  btnGameoverMenu: document.getElementById('btn-gameover-menu'),
  gameoverKicker: document.getElementById('gameover-kicker'),
  gameoverScore: document.getElementById('gameover-score'),
  gameoverSub: document.getElementById('gameover-sub'),
  gameoverBest: document.getElementById('gameover-best'),
  gameoverCombo: document.getElementById('gameover-combo'),
  gameoverAccuracy: document.getElementById('gameover-accuracy'),
  gameoverPhase: document.getElementById('gameover-phase')
};

const ctx = el.canvas.getContext('2d');

function loadStats() {
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return { bestByDiff: { chill: 0, arcade: 0, overdrive: 0 }, maxCombo: 0, gamesPlayed: 0 };
    const parsed = JSON.parse(raw);
    return {
      bestByDiff: {
        chill: Number(parsed?.bestByDiff?.chill) || 0,
        arcade: Number(parsed?.bestByDiff?.arcade) || 0,
        overdrive: Number(parsed?.bestByDiff?.overdrive) || 0
      },
      maxCombo: Number(parsed?.maxCombo) || 0,
      gamesPlayed: Number(parsed?.gamesPlayed) || 0
    };
  } catch {
    return { bestByDiff: { chill: 0, arcade: 0, overdrive: 0 }, maxCombo: 0, gamesPlayed: 0 };
  }
}

function saveStats(stats) {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage failures
  }
}

const game = {
  state: 'TITLE_MENU', // 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER'
  difficulty: 'arcade',
  stats: loadStats(),
  score: 0,
  lives: 3,
  maxLives: 3,
  combo: 0,
  maxCombo: 0,
  hits: 0,
  perfects: 0,
  attempts: 0,
  phaseIndex: 0,
  currentNeon: PHASES[0].neon,
  currentRgb: PHASES[0].rgb,
  // Active pulse beat
  beatProgress: 0, // 0 -> 1.28 (1.0 is exact lock!)
  beatDuration: 1.68,
  beatResolved: false,
  beatCooldown: 0,
  isBonusBeat: false,
  targetX: 0,
  targetY: 0,
  // Optional decoy faulty tube
  decoyActive: false,
  decoyTimer: 0,
  decoyDuration: 1.5,
  decoyX: 0,
  decoyY: 0,
  // Visual FX
  width: window.innerWidth,
  height: window.innerHeight,
  dpr: Math.min(window.devicePixelRatio || 1, 2),
  particles: [],
  rings: [],
  motes: [],
  lastFrame: 0,
  rafId: null,
  bannerTimer: null,
  shakeTimer: null,
  hitFlashTimer: null,
  missFlashTimer: null
};

function resizeCanvas() {
  game.width = window.innerWidth;
  game.height = window.innerHeight;
  game.dpr = Math.min(window.devicePixelRatio || 1, 2);
  el.canvas.width = Math.floor(game.width * game.dpr);
  el.canvas.height = Math.floor(game.height * game.dpr);
  el.canvas.style.width = `${game.width}px`;
  el.canvas.style.height = `${game.height}px`;
  ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);

  if (game.state === 'TITLE_MENU') {
    game.targetX = game.width * 0.5;
    game.targetY = game.height * 0.5;
  } else {
    game.targetX = clamp(game.targetX, getSafeBounds().minX, getSafeBounds().maxX);
    game.targetY = clamp(game.targetY, getSafeBounds().minY, getSafeBounds().maxY);
    positionButton(el.targetBtn, game.targetX, game.targetY);
  }
}

function seedMotes() {
  game.motes = Array.from({ length: 28 }, () => ({
    x: Math.random() * game.width,
    y: Math.random() * game.height,
    r: 1 + Math.random() * 2.2,
    vy: -8 - Math.random() * 14,
    vx: (Math.random() - 0.5) * 6,
    alpha: 0.14 + Math.random() * 0.28
  }));
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function getSafeBounds() {
  const padX = Math.max(125, game.width * 0.16);
  const padTop = Math.max(145, game.height * 0.22);
  const padBottom = Math.max(135, game.height * 0.22);
  return {
    minX: Math.min(padX, game.width * 0.45),
    maxX: Math.max(game.width - padX, game.width * 0.55),
    minY: Math.min(padTop, game.height * 0.45),
    maxY: Math.max(game.height - padBottom, game.height * 0.55)
  };
}

function setTheme(neon, rgb, bg) {
  game.currentNeon = neon;
  game.currentRgb = rgb;
  const root = document.documentElement.style;
  root.setProperty('--clr-neon', neon);
  root.setProperty('--clr-neon-rgb', rgb);
  if (bg) {
    root.setProperty('--clr-bg', bg);
  }
}

function positionButton(node, x, y) {
  node.style.left = `${Math.round(x)}px`;
  node.style.top = `${Math.round(y)}px`;
}

function syncMuteUI() {
  el.iconSoundOn.hidden = sound.muted;
  el.iconSoundOff.hidden = !sound.muted;
  el.btnTitleMute.textContent = sound.muted ? 'Sound Off' : 'Sound On';
}

function syncTitleStats() {
  const best = game.stats.bestByDiff[game.difficulty] || 0;
  el.titleBest.textContent = best.toLocaleString();
  el.titleCombo.textContent = `${game.stats.maxCombo}x`;
  el.titlePlayed.textContent = String(game.stats.gamesPlayed);
}

function updateHud() {
  const best = Math.max(game.stats.bestByDiff[game.difficulty] || 0, game.score);
  el.hudScore.textContent = game.score.toLocaleString();
  el.hudBest.textContent = best.toLocaleString();
  el.hudCombo.textContent = `${game.combo}x`;

  const phase = PHASES[game.phaseIndex];
  el.hudPhase.textContent = `Phase ${phase.id} · ${phase.name}`;

  const fuses = el.hudFuses.querySelectorAll('.fuse');
  fuses.forEach((f, idx) => {
    const lit = idx < game.lives;
    f.classList.toggle('is-lit', lit);
    f.classList.toggle('is-lost', !lit);
  });
  el.hudLivesText.textContent = `${game.lives}/${game.maxLives}`;
}

function bumpStat(node) {
  node.classList.remove('is-bump');
  void node.offsetWidth;
  node.classList.add('is-bump');
}

function spawnPopup(text, x, y, kind = 'good') {
  const div = document.createElement('div');
  div.className = `popup is-${kind}`;
  div.textContent = text;
  div.style.left = `${Math.round(x)}px`;
  div.style.top = `${Math.round(y)}px`;
  el.popups.appendChild(div);
  setTimeout(() => div.remove(), 700);
}

function spawnParticles(x, y, rgb, count = 20, speed = 260) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const spd = speed * (0.4 + Math.random() * 0.78);
    game.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      size: 2 + Math.random() * 3.8,
      life: 1,
      decay: 1.7 + Math.random() * 1.1,
      rgb
    });
  }
}

function spawnRing(x, y, w, h, rgb, speed = 260) {
  game.rings.push({ x, y, w, h, rgb, life: 1, speed });
}

function triggerShake() {
  el.shell.classList.remove('is-shaking');
  void el.shell.offsetWidth;
  el.shell.classList.add('is-shaking');
  if (game.shakeTimer) clearTimeout(game.shakeTimer);
  game.shakeTimer = setTimeout(() => {
    el.shell.classList.remove('is-shaking');
  }, 280);
}

function showPhaseBanner(text) {
  el.phaseBanner.textContent = text;
  el.phaseBanner.hidden = false;
  if (game.bannerTimer) clearTimeout(game.bannerTimer);
  game.bannerTimer = setTimeout(() => {
    el.phaseBanner.hidden = true;
  }, 1450);
}

function setState(next) {
  game.state = next;
  el.screenTitle.hidden = next !== 'TITLE_MENU';
  el.screenPause.hidden = next !== 'PAUSED';
  el.screenGameover.hidden = next !== 'GAME_OVER';
  el.hud.hidden = next === 'TITLE_MENU';
  el.targetBtn.hidden = next !== 'PLAYING';
  if (next !== 'PLAYING') {
    el.decoyBtn.hidden = true;
    game.decoyActive = false;
  }
}

function startNewGame() {
  const startPhase = PHASES[0];
  game.score = 0;
  game.lives = game.maxLives;
  game.combo = 0;
  game.maxCombo = 0;
  game.hits = 0;
  game.perfects = 0;
  game.attempts = 0;
  game.phaseIndex = 0;
  game.particles = [];
  game.rings = [];
  game.decoyActive = false;
  game.beatCooldown = 0.2;
  game.beatResolved = false;
  el.popups.innerHTML = '';

  setTheme(startPhase.neon, startPhase.rgb, startPhase.bg);
  setState('PLAYING');
  updateHud();
  sound.playStart();

  game.targetX = game.width * 0.5;
  game.targetY = game.height * 0.52;
  spawnNextBeat(true);
}

function spawnNextBeat(forceCenter = false) {
  const diff = DIFFICULTIES[game.difficulty];
  const phase = PHASES[game.phaseIndex];
  const bounds = getSafeBounds();

  if (forceCenter || !phase.move) {
    game.targetX = game.width * 0.5;
    game.targetY = game.height * 0.52;
  } else {
    let nx = game.targetX;
    let ny = game.targetY;
    for (let i = 0; i < 6; i++) {
      nx = bounds.minX + Math.random() * (bounds.maxX - bounds.minX);
      ny = bounds.minY + Math.random() * (bounds.maxY - bounds.minY);
      const dist = Math.hypot(nx - game.targetX, ny - game.targetY);
      if (dist > 110) break;
    }
    game.targetX = nx;
    game.targetY = ny;
  }

  // Slight escalating tension within each phase
  const ramp = Math.max(diff.minDuration, diff.baseDuration * phase.speedFactor - (game.hits % 10) * 0.015);
  game.beatDuration = ramp;
  game.beatProgress = 0;
  game.beatResolved = false;

  // Overdrive cycles neon gas colors
  if (phase.id === 5) {
    const pick = OVERDRIVE_COLORS[game.hits % OVERDRIVE_COLORS.length];
    setTheme(pick.neon, pick.rgb, phase.bg);
  }

  // Golden 2x Bonus Beats appear starting Phase 3
  game.isBonusBeat = phase.id >= 3 && Math.random() < 0.24;
  el.targetBtn.classList.toggle('is-bonus', game.isBonusBeat);
  el.targetBtn.classList.remove('is-hit', 'is-miss', 'is-sweet-spot');
  el.targetBtn.textContent = game.isBonusBeat
    ? '2X!'
    : TARGET_LABELS[Math.floor(Math.random() * TARGET_LABELS.length)];
  positionButton(el.targetBtn, game.targetX, game.targetY);

  // Occasional cracked decoy tube in Phases 4 & 5
  if (phase.decoys && !game.decoyActive && Math.random() < 0.38) {
    let dx = bounds.minX;
    let dy = bounds.minY;
    for (let i = 0; i < 8; i++) {
      dx = bounds.minX + Math.random() * (bounds.maxX - bounds.minX);
      dy = bounds.minY + Math.random() * (bounds.maxY - bounds.minY);
      if (Math.hypot(dx - game.targetX, dy - game.targetY) > 195) break;
    }
    game.decoyActive = true;
    game.decoyTimer = 0;
    game.decoyDuration = Math.max(1.35, ramp * 1.15);
    game.decoyX = dx;
    game.decoyY = dy;
    el.decoyBtn.textContent = DECOY_LABELS[Math.floor(Math.random() * DECOY_LABELS.length)];
    positionButton(el.decoyBtn, dx, dy);
    el.decoyBtn.hidden = false;
  }
}

function checkPhaseAdvance() {
  for (let i = PHASES.length - 1; i > game.phaseIndex; i--) {
    if (game.hits >= PHASES[i].minHits) {
      game.phaseIndex = i;
      const p = PHASES[i];
      setTheme(p.neon, p.rgb, p.bg);
      sound.playPhaseUp();
      showPhaseBanner(`Phase ${p.id}: ${p.name}`);
      spawnRing(game.targetX, game.targetY, 220, 90, p.rgb, 420);
      break;
    }
  }
}

function getButtonRect() {
  const r = el.targetBtn.getBoundingClientRect();
  return {
    cx: r.left + r.width / 2,
    cy: r.top + r.height / 2,
    w: Math.max(150, r.width),
    h: Math.max(66, r.height)
  };
}

function handleAttempt() {
  if (game.state !== 'PLAYING' || game.beatResolved || game.beatCooldown > 0) return;
  game.attempts += 1;

  const diff = DIFFICULTIES[game.difficulty];
  const delta = Math.abs(1 - game.beatProgress);
  const rect = getButtonRect();

  if (delta <= diff.perfectWindow) {
    // PERFECT HIT
    game.beatResolved = true;
    game.hits += 1;
    game.perfects += 1;
    game.combo += 1;
    game.maxCombo = Math.max(game.maxCombo, game.combo);

    const mult = (1 + Math.floor(game.combo / 5) * 0.5) * diff.scoreMult * (game.isBonusBeat ? 2 : 1);
    const pts = Math.round(150 * mult);
    game.score += pts;

    const fxRgb = game.isBonusBeat ? '255, 212, 59' : game.currentRgb;
    spawnPopup(game.isBonusBeat ? `2X PERFECT +${pts}` : `PERFECT +${pts}`, rect.cx, rect.cy - 44, game.isBonusBeat ? 'bonus' : 'perfect');
    spawnParticles(rect.cx, rect.cy, fxRgb, game.isBonusBeat ? 34 : 24, game.isBonusBeat ? 340 : 280);
    spawnRing(rect.cx, rect.cy, rect.w, rect.h, fxRgb, 360);
    sound.playPerfect(game.combo, game.isBonusBeat);

    el.targetBtn.classList.add('is-hit');
    bumpStat(el.hudScore);
    if (game.combo >= 3) bumpStat(el.hudCombo);
    checkPhaseAdvance();
    updateHud();
    game.beatCooldown = 0.14;
  } else if (delta <= diff.goodWindow) {
    // GOOD HIT
    game.beatResolved = true;
    game.hits += 1;
    game.combo += 1;
    game.maxCombo = Math.max(game.maxCombo, game.combo);

    const mult = (1 + Math.floor(game.combo / 5) * 0.5) * diff.scoreMult * (game.isBonusBeat ? 2 : 1);
    const pts = Math.round(80 * mult);
    game.score += pts;

    const label = game.beatProgress < 1 ? 'EARLY' : 'LATE';
    spawnPopup(`${label} +${pts}`, rect.cx, rect.cy - 40, 'good');
    spawnParticles(rect.cx, rect.cy, game.currentRgb, 14, 210);
    spawnRing(rect.cx, rect.cy, rect.w, rect.h, game.currentRgb, 230);
    sound.playGood(game.combo);

    el.targetBtn.classList.add('is-hit');
    bumpStat(el.hudScore);
    checkPhaseAdvance();
    updateHud();
    game.beatCooldown = 0.14;
  } else {
    // Too early miss
    const reason = game.beatProgress < 1 ? 'TOO EARLY' : 'TOO LATE';
    registerMiss(reason, rect.cx, rect.cy - 36);
  }
}

function handleDecoyTap() {
  if (game.state !== 'PLAYING' || !game.decoyActive) return;
  game.attempts += 1;
  const x = game.decoyX;
  const y = game.decoyY;
  game.decoyActive = false;
  el.decoyBtn.hidden = true;
  spawnParticles(x, y, '255, 59, 92', 22, 260);
  registerMiss('FAULT TUBE!', x, y - 36, false);
}

function registerMiss(label, x, y, resolveBeat = true) {
  game.combo = 0;
  game.lives = Math.max(0, game.lives - 1);
  if (resolveBeat) {
    game.beatResolved = true;
    game.beatCooldown = 0.3;
  }

  sound.playMiss();
  triggerShake();
  spawnPopup(label, x, y, 'miss');
  spawnParticles(x, y + 32, '255, 59, 92', 16, 220);

  el.targetBtn.classList.remove('is-miss');
  void el.targetBtn.offsetWidth;
  el.targetBtn.classList.add('is-miss');
  updateHud();

  if (game.lives <= 0) {
    finishGame();
  }
}

function finishGame() {
  const prevBest = game.stats.bestByDiff[game.difficulty] || 0;
  const isNewBest = game.score > prevBest;
  if (isNewBest) {
    game.stats.bestByDiff[game.difficulty] = game.score;
  }
  game.stats.maxCombo = Math.max(game.stats.maxCombo, game.maxCombo);
  game.stats.gamesPlayed += 1;
  saveStats(game.stats);

  const accuracy = game.attempts > 0 ? Math.round((game.perfects / game.attempts) * 100) : 0;
  const phase = PHASES[game.phaseIndex];

  el.gameoverKicker.textContent = isNewBest ? 'New High Score' : `${DIFFICULTIES[game.difficulty].label} Run Complete`;
  el.gameoverScore.textContent = game.score.toLocaleString();
  el.gameoverSub.textContent = `Circuit blown on Phase ${phase.id} · ${phase.name}`;
  el.gameoverBest.textContent = game.stats.bestByDiff[game.difficulty].toLocaleString();
  el.gameoverCombo.textContent = `${game.maxCombo}x`;
  el.gameoverAccuracy.textContent = `${accuracy}%`;
  el.gameoverPhase.textContent = String(phase.id);

  sound.playGameOver();
  syncTitleStats();
  setState('GAME_OVER');
}

function returnToMenu() {
  const orig = PHASES[0];
  setTheme(orig.neon, orig.rgb, orig.bg);
  syncTitleStats();
  setState('TITLE_MENU');
}

function togglePause() {
  if (game.state === 'PLAYING') {
    setState('PAUSED');
  } else if (game.state === 'PAUSED') {
    game.lastFrame = performance.now();
    setState('PLAYING');
  }
}

function drawRoundedRect(x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function updateAndRender(dt) {
  ctx.clearRect(0, 0, game.width, game.height);

  // Subtle drifting ambient motes
  for (const m of game.motes) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.y < -10) {
      m.y = game.height + 10;
      m.x = Math.random() * game.width;
    }
    if (m.x < -10) m.x = game.width + 10;
    if (m.x > game.width + 10) m.x = -10;
    ctx.fillStyle = `rgba(${game.currentRgb}, ${m.alpha})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Active timing logic
  if (game.state === 'PLAYING') {
    // Decoy tube lifecycle
    if (game.decoyActive) {
      game.decoyTimer += dt;
      if (game.decoyTimer >= game.decoyDuration) {
        const dx = game.decoyX;
        const dy = game.decoyY;
        game.decoyActive = false;
        el.decoyBtn.hidden = true;
        game.score += 100;
        spawnPopup('DODGED +100', dx, dy - 28, 'dodge');
        sound.playDodge();
        updateHud();
      }
    }

    if (game.beatCooldown > 0) {
      game.beatCooldown -= dt;
      if (game.beatCooldown <= 0 && game.beatResolved && game.lives > 0) {
        spawnNextBeat(false);
      }
    } else if (!game.beatResolved) {
      game.beatProgress += dt / game.beatDuration;
      const diff = DIFFICULTIES[game.difficulty];
      const delta = Math.abs(1 - game.beatProgress);
      el.targetBtn.classList.toggle('is-sweet-spot', delta <= diff.goodWindow);

      // Draw shrinking target ring around button
      const rect = getButtonRect();
      const scale = Math.max(0.96, 1 + (1 - game.beatProgress) * 1.18);
      const rw = rect.w * scale + 10;
      const rh = rect.h * scale + 10;
      const rx = rect.cx - rw / 2;
      const ry = rect.cy - rh / 2;
      const ringRgb = game.isBonusBeat ? '255, 212, 59' : game.currentRgb;
      const inPerfect = delta <= diff.perfectWindow;
      const inGood = delta <= diff.goodWindow;

      ctx.save();
      drawRoundedRect(rx, ry, rw, rh, 14 + scale * 4);
      ctx.strokeStyle = inPerfect
        ? `rgba(${ringRgb}, 0.98)`
        : inGood
        ? `rgba(${ringRgb}, 0.78)`
        : `rgba(${ringRgb}, ${clamp(0.2 + game.beatProgress * 0.52, 0.2, 0.72)})`;
      ctx.lineWidth = inPerfect ? 4.5 : inGood ? 3.5 : 2.5;
      ctx.shadowColor = `rgba(${ringRgb}, 0.9)`;
      ctx.shadowBlur = inPerfect ? 22 : inGood ? 14 : 8;
      ctx.stroke();
      ctx.restore();

      // Ghost lock guide outline at exact 1.0 position when close
      if (game.beatProgress > 0.55) {
        ctx.save();
        drawRoundedRect(rect.cx - rect.w / 2 - 3, rect.cy - rect.h / 2 - 3, rect.w + 6, rect.h + 6, 14);
        ctx.strokeStyle = `rgba(255, 255, 255, ${inPerfect ? 0.55 : 0.16})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // Expired beat -> Miss!
      if (game.beatProgress > 1 + diff.goodWindow + 0.04) {
        game.attempts += 1;
        registerMiss('MISSED', rect.cx, rect.cy - 36);
      }
    }
  }

  // Shockwave rings
  for (let i = game.rings.length - 1; i >= 0; i--) {
    const r = game.rings[i];
    r.life -= dt * 2.2;
    if (r.life <= 0) {
      game.rings.splice(i, 1);
      continue;
    }
    r.w += r.speed * dt;
    r.h += r.speed * 0.55 * dt;
    ctx.save();
    drawRoundedRect(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, 18);
    ctx.strokeStyle = `rgba(${r.rgb}, ${r.life * 0.72})`;
    ctx.lineWidth = 2.5 * r.life + 1;
    ctx.stroke();
    ctx.restore();
  }

  // Spark particles
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.life -= p.decay * dt;
    if (p.life <= 0) {
      game.particles.splice(i, 1);
      continue;
    }
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    ctx.fillStyle = `rgba(${p.rgb}, ${p.life})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
  }
}

function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - game.lastFrame) / 1000));
  game.lastFrame = now;
  if (game.state !== 'PAUSED') {
    updateAndRender(dt);
  }
  game.rafId = requestAnimationFrame(loop);
}

function wireEvents() {
  window.addEventListener('resize', resizeCanvas);

  // Difficulty buttons
  document.querySelectorAll('.diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      game.difficulty = btn.dataset.difficulty;
      document.querySelectorAll('.diff-btn').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      sound.playTick();
      syncTitleStats();
    });
  });

  // Start / Hero Neon Button
  el.btnStart.addEventListener('click', startNewGame);
  el.btnHeroPlay.addEventListener('click', startNewGame);

  // Mute toggles
  const handleMute = () => {
    sound.toggleMute();
    syncMuteUI();
  };
  el.btnMute.addEventListener('click', handleMute);
  el.btnTitleMute.addEventListener('click', handleMute);

  // Pause & Navigation
  el.btnPause.addEventListener('click', togglePause);
  el.btnResume.addEventListener('click', togglePause);
  el.btnPauseRestart.addEventListener('click', startNewGame);
  el.btnPauseMenu.addEventListener('click', returnToMenu);
  el.btnPlayAgain.addEventListener('click', startNewGame);
  el.btnGameoverMenu.addEventListener('click', returnToMenu);

  // Active gameplay input (pointerdown for crisp zero-latency response!)
  el.arena.addEventListener('pointerdown', (e) => {
    if (game.state !== 'PLAYING') return;
    if (e.target === el.decoyBtn || el.decoyBtn.contains(e.target)) {
      e.preventDefault();
      handleDecoyTap();
      return;
    }
    e.preventDefault();
    handleAttempt();
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (game.state === 'PLAYING' || game.state === 'PAUSED') {
        e.preventDefault();
        togglePause();
      }
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (game.state === 'PLAYING') {
        e.preventDefault();
        if (!e.repeat) handleAttempt();
      } else if (game.state === 'TITLE_MENU' && e.target === document.body) {
        e.preventDefault();
        startNewGame();
      } else if (game.state === 'GAME_OVER' && e.target === document.body) {
        e.preventDefault();
        startNewGame();
      }
    }
    if (e.code === 'KeyM') {
      handleMute();
    }
  });
}

// Boot
resizeCanvas();
seedMotes();
syncMuteUI();
syncTitleStats();
wireEvents();
setState('TITLE_MENU');
game.lastFrame = performance.now();
game.rafId = requestAnimationFrame(loop);
