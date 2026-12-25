import { sound } from './audio.js';
import { SKINS, evaluateNewUnlocks, getSkinById } from './skins.js';
import { ARENA_THEMES, evaluateThemeUnlocks, getThemeById } from './themes.js';
import { renderScoreCardDataUrl, shareOrDownloadScoreCard } from './scorecard.js';
import {
  addLeaderboardEntry,
  clearLeaderboard,
  getTodayDateKey,
  getYesterdayDateKey,
  loadLeaderboard,
  loadPrefs,
  loadSkinState,
  loadStats,
  loadThemeState,
  qualifiesForLeaderboard,
  savePrefs,
  saveSkinState,
  saveStats,
  saveThemeState,
  scoreKey
} from './storage.js';

const MODES = {
  classic: { label: 'Classic' },
  zen: { label: 'Zen' },
  time: { label: 'Time Attack', durationSec: 60 },
  bossrush: { label: 'Boss Rush' },
  daily: { label: 'Daily Challenge', goalScore: 2000 }
};

const DIFFICULTIES = {
  chill: { label: 'Chill', baseDuration: 2.0, minDuration: 1.06, perfectWindow: 0.15, goodWindow: 0.29, scoreMult: 0.85, baseBpm: 94 },
  arcade: { label: 'Arcade', baseDuration: 1.66, minDuration: 0.84, perfectWindow: 0.12, goodWindow: 0.24, scoreMult: 1, baseBpm: 108 },
  overdrive: { label: 'Overdrive', baseDuration: 1.34, minDuration: 0.68, perfectWindow: 0.098, goodWindow: 0.2, scoreMult: 1.4, baseBpm: 124 }
};

const PHASES = [
  { id: 1, name: 'Classic Neon', minHits: 0, neon: '#14ff62', rgb: '20, 255, 98', bg: '#32202b', move: false, decoys: false, chains: false, speedFactor: 1.0, bpmAdd: 0 },
  { id: 2, name: 'Drifting Tube', minHits: 6, neon: '#00f0ff', rgb: '0, 240, 255', bg: '#0b1220', move: true, decoys: false, chains: false, speedFactor: 0.92, bpmAdd: 6 },
  { id: 3, name: 'Solar Surge', minHits: 14, neon: '#ffaa00', rgb: '255, 170, 0', bg: '#221810', move: true, decoys: false, chains: true, speedFactor: 0.84, bpmAdd: 12 },
  { id: 4, name: 'Faulty Signals', minHits: 24, neon: '#ff1493', rgb: '255, 20, 147', bg: '#231020', move: true, decoys: true, chains: true, speedFactor: 0.77, bpmAdd: 18 },
  { id: 5, name: 'Boss Overload', minHits: 34, neon: '#ff3b5c', rgb: '255, 59, 92', bg: '#1e0b14', move: true, decoys: true, chains: true, speedFactor: 0.71, bpmAdd: 24 }
];

const BOSS_NAMES = [
  'Neon Sentinel',
  'Prism Hydra',
  'Solar Warden',
  'Hyperion Core',
  'Circuit Overlord'
];

const OVERDRIVE_COLORS = [
  { neon: '#ff3b5c', rgb: '255, 59, 92' },
  { neon: '#00f0ff', rgb: '0, 240, 255' },
  { neon: '#ff1493', rgb: '255, 20, 147' },
  { neon: '#ffaa00', rgb: '255, 170, 0' },
  { neon: '#b4ff00', rgb: '180, 255, 0' }
];

const TARGET_LABELS = ['TAP', 'HIT', 'SYNC', 'PULSE', 'LOCK'];
const DECOY_LABELS = ['FAULT', 'STOP', 'NO!'];
const POWERUP_KINDS = [
  { kind: 'slow', label: 'SLOW', duration: 6.5 },
  { kind: 'shield', label: 'SHIELD', duration: 0 },
  { kind: 'fever', label: 'FEVER+', duration: 0 }
];

const el = {
  shell: document.getElementById('game-shell'),
  canvas: document.getElementById('fx-canvas'),
  hud: document.getElementById('hud'),
  hudScore: document.getElementById('hud-score'),
  hudSecondLabel: document.getElementById('hud-second-label'),
  hudSecondVal: document.getElementById('hud-second-val'),
  hudCombo: document.getElementById('hud-combo'),
  hudPhase: document.getElementById('hud-phase'),
  hudEffect: document.getElementById('hud-effect'),
  feverWrap: document.querySelector('.fever-wrap'),
  feverLabel: document.getElementById('fever-label'),
  feverFill: document.getElementById('fever-fill'),
  feverPct: document.getElementById('fever-pct'),
  hudFuses: document.getElementById('hud-fuses'),
  hudLivesText: document.getElementById('hud-lives-text'),
  bossBar: document.getElementById('boss-bar'),
  bossTitle: document.getElementById('boss-title'),
  bossHpText: document.getElementById('boss-hp-text'),
  bossFill: document.getElementById('boss-fill'),
  arena: document.getElementById('arena'),
  targetBtn: document.getElementById('target-button'),
  targetLabel: document.getElementById('target-label'),
  targetSub: document.getElementById('target-sub'),
  targetPips: document.getElementById('target-pips'),
  holdTrack: document.getElementById('hold-track'),
  holdFill: document.getElementById('hold-fill'),
  chainLayer: document.getElementById('chain-layer'),
  chainNodes: [
    document.getElementById('chain-node-0'),
    document.getElementById('chain-node-1'),
    document.getElementById('chain-node-2')
  ],
  decoyBtn: document.getElementById('decoy-button'),
  powerupToken: document.getElementById('powerup-token'),
  powerupName: document.getElementById('powerup-name'),
  powerupTimer: document.getElementById('powerup-timer'),
  popups: document.getElementById('popups'),
  phaseBanner: document.getElementById('phase-banner'),
  screenTitle: document.getElementById('screen-title'),
  screenPause: document.getElementById('screen-pause'),
  screenGameover: document.getElementById('screen-gameover'),
  screenLocker: document.getElementById('screen-locker'),
  screenLeaderboard: document.getElementById('screen-leaderboard'),
  screenAudio: document.getElementById('screen-audio'),
  screenAccess: document.getElementById('screen-access'),
  modeContext: document.getElementById('mode-context'),
  titleBest: document.getElementById('title-best'),
  titleCombo: document.getElementById('title-combo'),
  titleBosses: document.getElementById('title-bosses'),
  titleStreak: document.getElementById('title-streak'),
  titlePlayed: document.getElementById('title-played'),
  lockerProgress: document.getElementById('locker-progress'),
  lockerSubtitle: document.getElementById('locker-subtitle'),
  lockerGrid: document.getElementById('locker-grid'),
  lbTableWrap: document.getElementById('lb-table-wrap'),
  btnStart: document.getElementById('btn-start'),
  btnHeroPlay: document.getElementById('btn-hero-play'),
  btnOpenLocker: document.getElementById('btn-open-locker'),
  btnCloseLocker: document.getElementById('btn-close-locker'),
  btnOpenScores: document.getElementById('btn-open-scores'),
  btnCloseScores: document.getElementById('btn-close-scores'),
  btnScoresDone: document.getElementById('btn-scores-done'),
  btnClearScores: document.getElementById('btn-clear-scores'),
  btnOpenAudio: document.getElementById('btn-open-audio'),
  btnCloseAudio: document.getElementById('btn-close-audio'),
  btnAudioDone: document.getElementById('btn-audio-done'),
  btnAudioPreview: document.getElementById('btn-audio-preview'),
  btnOpenAccess: document.getElementById('btn-open-access'),
  btnPauseAccess: document.getElementById('btn-pause-access'),
  btnCloseAccess: document.getElementById('btn-close-access'),
  btnAccessDone: document.getElementById('btn-access-done'),
  btnAccessReset: document.getElementById('btn-access-reset'),
  optReducedFlash: document.getElementById('opt-reduced-flash'),
  optHighContrast: document.getElementById('opt-high-contrast'),
  optColorblindCues: document.getElementById('opt-colorblind-cues'),
  titleMusicVol: document.getElementById('title-music-vol'),
  titleMusicVal: document.getElementById('title-music-val'),
  titleSfxVol: document.getElementById('title-sfx-vol'),
  titleSfxVal: document.getElementById('title-sfx-val'),
  pauseMusicVol: document.getElementById('pause-music-vol'),
  pauseMusicVal: document.getElementById('pause-music-val'),
  pauseSfxVol: document.getElementById('pause-sfx-vol'),
  pauseSfxVal: document.getElementById('pause-sfx-val'),
  btnMusic: document.getElementById('btn-music'),
  musicSlash: document.getElementById('music-slash'),
  btnSfx: document.getElementById('btn-sfx'),
  sfxWave1: document.getElementById('sfx-wave-1'),
  sfxSlash: document.getElementById('sfx-slash'),
  sfxSlash2: document.getElementById('sfx-slash-2'),
  btnPause: document.getElementById('btn-pause'),
  btnPauseMusic: document.getElementById('btn-pause-music'),
  btnPauseSfx: document.getElementById('btn-pause-sfx'),
  btnResume: document.getElementById('btn-resume'),
  btnPauseRestart: document.getElementById('btn-pause-restart'),
  btnPauseMenu: document.getElementById('btn-pause-menu'),
  btnPlayAgain: document.getElementById('btn-play-again'),
  btnShareCard: document.getElementById('btn-share-card'),
  sharePreview: document.getElementById('share-preview'),
  sharePreviewImg: document.getElementById('share-preview-img'),
  sharePreviewStatus: document.getElementById('share-preview-status'),
  btnGameoverScores: document.getElementById('btn-gameover-scores'),
  btnGameoverMenu: document.getElementById('btn-gameover-menu'),
  gameoverKicker: document.getElementById('gameover-kicker'),
  gameoverScore: document.getElementById('gameover-score'),
  gameoverSub: document.getElementById('gameover-sub'),
  unlockCallout: document.getElementById('unlock-callout'),
  initialsForm: document.getElementById('initials-form'),
  initialsInput: document.getElementById('initials-input'),
  gameoverBest: document.getElementById('gameover-best'),
  gameoverCombo: document.getElementById('gameover-combo'),
  gameoverAccuracy: document.getElementById('gameover-accuracy'),
  gameoverFourthLabel: document.getElementById('gameover-fourth-label'),
  gameoverFourthVal: document.getElementById('gameover-fourth-val')
};

const ctx = el.canvas.getContext('2d');

const game = {
  state: 'TITLE_MENU',
  mode: 'classic',
  difficulty: 'arcade',
  lockerTab: 'skins',
  lbFilter: 'all',
  stats: loadStats(),
  skinState: loadSkinState(),
  themeState: loadThemeState(),
  prefs: loadPrefs(),
  leaderboard: loadLeaderboard(),
  lastSavedScoreId: null,
  lastRunSummary: null,
  clearConfirmArmed: false,
  runUnlocks: [],
  previewingTrack: false,
  rng: Math.random,
  dailyDate: getTodayDateKey(),
  dailyGoalMet: false,

  // Run state
  score: 0,
  lives: 3,
  maxLives: 3,
  shielded: false,
  timeLeft: 60,
  combo: 0,
  maxCombo: 0,
  hits: 0,
  perfects: 0,
  attempts: 0,
  phaseIndex: 0,
  currentNeon: PHASES[0].neon,
  currentRgb: PHASES[0].rgb,

  // Boss Overload / Boss Rush state
  bossActive: false,
  bossEnraged: false,
  bossLevel: 1,
  bossHp: 8,
  bossMaxHp: 8,
  bossesClearedThisRun: 0,
  nextBossAtHits: 34,

  // Power-ups & Fever
  feverCharge: 0,
  feverTimeLeft: 0,
  slowMoTimeLeft: 0,
  tokenActive: false,
  tokenKind: null,
  tokenTimer: 0,
  tokenDuration: 5.5,
  tokenX: 0,
  tokenY: 0,
  beatsUntilToken: 7,

  // Active beat state
  beatType: 'single',
  isBonusBeat: false,
  doubleTapCount: 0,
  beatProgress: 0,
  beatDuration: 1.66,
  beatResolved: false,
  beatCooldown: 0,
  isHolding: false,
  holdProgress: 0,
  holdRequiredSec: 0.72,
  targetX: 0,
  targetY: 0,

  // 1-2-3 Chain sequence state
  chainPoints: [],
  chainStep: 0,
  chainTimer: 0,
  chainDuration: 3.4,

  // Decoy tube
  decoyActive: false,
  decoyTimer: 0,
  decoyDuration: 1.5,
  decoyX: 0,
  decoyY: 0,

  // Reactive visual FX
  gridScroll: 0,
  beatGlow: 0,
  width: window.innerWidth,
  height: window.innerHeight,
  dpr: Math.min(window.devicePixelRatio || 1, 2),
  particles: [],
  rings: [],
  motes: [],
  lastFrame: 0,
  bannerTimer: null,
  shakeTimer: null,
  beatPulseTimer: null,
  clearConfirmTimer: null
};

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seedStr) {
  let a = hashSeed(seedStr) || 1;
  return function nextRand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rand() {
  return game.rng();
}

function getDailyGoal() {
  if (game.difficulty === 'chill') return 1600;
  if (game.difficulty === 'overdrive') return 2600;
  return 2000;
}

function getBossName(level) {
  return BOSS_NAMES[(level - 1) % BOSS_NAMES.length];
}

function getSafeBounds() {
  const padX = Math.max(120, game.width * 0.16);
  const padTop = game.bossActive ? Math.max(185, game.height * 0.27) : Math.max(150, game.height * 0.22);
  const padBottom = Math.max(145, game.height * 0.24);
  return {
    minX: Math.min(padX, game.width * 0.44),
    maxX: Math.max(game.width - padX, game.width * 0.56),
    minY: Math.min(padTop, game.height * 0.46),
    maxY: Math.max(game.height - padBottom, game.height * 0.58)
  };
}

function resizeCanvas() {
  game.width = window.innerWidth;
  game.height = window.innerHeight;
  game.dpr = Math.min(window.devicePixelRatio || 1, 2);
  el.canvas.width = Math.floor(game.width * game.dpr);
  el.canvas.height = Math.floor(game.height * game.dpr);
  el.canvas.style.width = `${game.width}px`;
  el.canvas.style.height = `${game.height}px`;
  ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);

  if (game.state === 'PLAYING') {
    const b = getSafeBounds();
    game.targetX = clamp(game.targetX, b.minX, b.maxX);
    game.targetY = clamp(game.targetY, b.minY, b.maxY);
    positionNode(el.targetBtn, game.targetX, game.targetY);
  }
}

function seedMotes() {
  game.motes = Array.from({ length: 28 }, () => ({
    x: Math.random() * game.width,
    y: Math.random() * game.height,
    r: 1 + Math.random() * 2.2,
    vy: -9 - Math.random() * 14,
    vx: (Math.random() - 0.5) * 6,
    alpha: 0.14 + Math.random() * 0.26
  }));
}

function positionNode(node, x, y) {
  node.style.left = `${Math.round(x)}px`;
  node.style.top = `${Math.round(y)}px`;
}

function setTheme(neon, rgb, bg) {
  const activeArena = getThemeById(game.themeState.equipped);
  const useArenaOverride = activeArena.id !== 'grid-classic' && !game.bossActive;
  const finalNeon = useArenaOverride && activeArena.neon ? activeArena.neon : neon;
  const finalRgb = useArenaOverride && activeArena.rgb ? activeArena.rgb : rgb;
  const finalBg = game.prefs.highContrast
    ? '#07090e'
    : activeArena.id !== 'grid-classic'
    ? activeArena.bg
    : bg;

  game.currentNeon = finalNeon;
  game.currentRgb = finalRgb;
  const root = document.documentElement.style;
  root.setProperty('--clr-neon', finalNeon);
  root.setProperty('--clr-neon-rgb', finalRgb);
  if (finalBg) root.setProperty('--clr-bg', finalBg);
}

function applyEquippedSkin() {
  const skin = getSkinById(game.skinState.equipped);
  const allSkinClasses = SKINS.map((s) => s.className);
  [el.btnHeroPlay, el.targetBtn].forEach((node) => {
    node.classList.remove(...allSkinClasses);
    node.classList.add(skin.className);
  });
  updateLockerProgress();
}

function updateLockerProgress() {
  const unlockedTotal = game.skinState.unlocked.length + game.themeState.unlocked.length;
  const catalogTotal = SKINS.length + ARENA_THEMES.length;
  el.lockerProgress.textContent = `${unlockedTotal}/${catalogTotal}`;
}

function applyAccessibilityPrefs() {
  el.shell.classList.toggle('is-reduced-flash', Boolean(game.prefs.reducedFlash));
  el.shell.classList.toggle('is-high-contrast', Boolean(game.prefs.highContrast));
  el.shell.classList.toggle('is-cb-cues', Boolean(game.prefs.colorblindCues));

  el.optReducedFlash.checked = Boolean(game.prefs.reducedFlash);
  el.optHighContrast.checked = Boolean(game.prefs.highContrast);
  el.optColorblindCues.checked = Boolean(game.prefs.colorblindCues);

  const phase = PHASES[game.phaseIndex] || PHASES[0];
  setTheme(phase.neon, phase.rgb, phase.bg);
}

function syncAudioUI() {
  const mMuted = sound.musicMuted;
  const sMuted = sound.sfxMuted;
  const mPct = Math.round(sound.musicVol * 100);
  const sPct = Math.round(sound.sfxVol * 100);

  el.musicSlash.hidden = !mMuted;
  el.btnMusic.classList.toggle('is-muted', mMuted);
  el.btnPauseMusic.textContent = mMuted ? 'Music Off' : 'Music On';

  el.sfxWave1.hidden = sMuted;
  el.sfxSlash.hidden = !sMuted;
  el.sfxSlash2.hidden = !sMuted;
  el.btnSfx.classList.toggle('is-muted', sMuted);
  el.btnPauseSfx.textContent = sMuted ? 'SFX Off' : 'SFX On';

  el.titleMusicVol.value = String(mPct);
  el.titleMusicVal.textContent = `${mPct}%`;
  el.pauseMusicVol.value = String(mPct);
  el.pauseMusicVal.textContent = `${mPct}%`;

  el.titleSfxVol.value = String(sPct);
  el.titleSfxVal.textContent = `${sPct}%`;
  el.pauseSfxVol.value = String(sPct);
  el.pauseSfxVal.textContent = `${sPct}%`;

  document.querySelectorAll('[data-music-style]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.musicStyle === sound.musicStyle);
  });

  el.btnAudioPreview.textContent = game.previewingTrack ? 'Stop Preview' : 'Preview Track';
}

function syncTrackTempo() {
  const diff = DIFFICULTIES[game.difficulty];
  const phase = PHASES[game.phaseIndex];
  const enragedAdd = game.bossEnraged ? 8 : 0;
  sound.setTrackState({
    bpm: diff.baseBpm + phase.bpmAdd + (game.bossLevel - 1) * 4 + enragedAdd,
    phaseId: phase.id,
    slowMo: game.slowMoTimeLeft > 0,
    fever: game.feverTimeLeft > 0,
    boss: game.bossActive
  });
}

function syncTitleStats() {
  const k = scoreKey(game.mode, game.difficulty);
  const best = game.stats.bestByKey[k] || 0;
  el.titleBest.textContent = best.toLocaleString();
  el.titleCombo.textContent = `${game.stats.maxCombo}x`;
  el.titleBosses.textContent = String(game.stats.bossesDefeated || 0);
  el.titleStreak.textContent = `${game.stats.dailyStreak || 0}d`;
  el.titlePlayed.textContent = String(game.stats.gamesPlayed);
  updateLockerProgress();

  const today = getTodayDateKey();
  if (game.mode === 'daily') {
    const todayBest = game.stats.dailyBestByDate[today] || 0;
    const cleared = game.stats.dailyLastCompletedDate === today;
    el.modeContext.hidden = false;
    el.modeContext.textContent = cleared
      ? `Daily ${today} cleared · Best ${todayBest.toLocaleString()} pts · Streak ${game.stats.dailyStreak || 0}d`
      : `Daily ${today} · Target ${getDailyGoal().toLocaleString()} pts · Today's best ${todayBest.toLocaleString()}`;
  } else if (game.mode === 'bossrush') {
    el.modeContext.hidden = false;
    el.modeContext.textContent = `Endless multi-phase Bosses · Best Wave: Lv.${Math.max(1, game.stats.bossRushBestWave || 0)}`;
  } else {
    el.modeContext.hidden = true;
  }
}

function updateHud() {
  const k = scoreKey(game.mode, game.difficulty);
  const best = Math.max(game.stats.bestByKey[k] || 0, game.score);
  el.hudScore.textContent = game.score.toLocaleString();

  if (game.mode === 'time') {
    el.hudSecondLabel.textContent = 'Time';
    el.hudSecondVal.textContent = `${Math.max(0, game.timeLeft).toFixed(1)}s`;
    el.hudSecondVal.classList.toggle('is-low-time', game.timeLeft <= 10);
  } else if (game.mode === 'daily') {
    const goal = getDailyGoal();
    el.hudSecondLabel.textContent = game.dailyGoalMet ? 'Daily Cleared' : 'Daily Goal';
    el.hudSecondVal.textContent = game.dailyGoalMet ? `${game.score.toLocaleString()}` : goal.toLocaleString();
    el.hudSecondVal.classList.remove('is-low-time');
  } else if (game.mode === 'bossrush') {
    el.hudSecondLabel.textContent = 'Boss Wave';
    el.hudSecondVal.textContent = `Lv.${game.bossLevel}`;
    el.hudSecondVal.classList.remove('is-low-time');
  } else {
    el.hudSecondLabel.textContent = 'Best';
    el.hudSecondVal.textContent = best.toLocaleString();
    el.hudSecondVal.classList.remove('is-low-time');
  }

  el.hudCombo.textContent = `${game.combo}x`;

  const phase = PHASES[game.phaseIndex];
  el.hudPhase.textContent = game.bossActive
    ? `${getBossName(game.bossLevel)} · Lv.${game.bossLevel}`
    : game.mode === 'zen'
    ? `Zen · ${phase.name}`
    : game.mode === 'daily'
    ? `Daily · ${phase.name}`
    : `Phase ${phase.id} · ${phase.name}`;

  if (game.slowMoTimeLeft > 0) {
    el.hudEffect.hidden = false;
    el.hudEffect.textContent = `Slow-Mo ${game.slowMoTimeLeft.toFixed(1)}s`;
  } else if (game.shielded) {
    el.hudEffect.hidden = false;
    el.hudEffect.textContent = 'Shield Ready';
  } else if (game.bossEnraged && game.bossActive) {
    el.hudEffect.hidden = false;
    el.hudEffect.textContent = 'Phase 2 Enraged';
  } else {
    el.hudEffect.hidden = true;
  }

  const feverActive = game.feverTimeLeft > 0;
  el.feverWrap.classList.toggle('is-active', feverActive);
  el.shell.classList.toggle('is-fever', feverActive);
  el.shell.classList.toggle('is-slowmo', game.slowMoTimeLeft > 0);
  el.shell.classList.toggle('is-boss', game.bossActive);
  el.shell.classList.toggle('is-boss-enraged', game.bossActive && game.bossEnraged);

  if (feverActive) {
    const pct = clamp((game.feverTimeLeft / 7) * 100, 0, 100);
    el.feverLabel.textContent = 'FEVER 3X';
    el.feverFill.style.width = `${pct}%`;
    el.feverPct.textContent = `${game.feverTimeLeft.toFixed(1)}s`;
  } else {
    el.feverLabel.textContent = 'Fever';
    el.feverFill.style.width = `${Math.round(game.feverCharge)}%`;
    el.feverPct.textContent = `${Math.round(game.feverCharge)}%`;
  }

  el.bossBar.hidden = !game.bossActive || game.state !== 'PLAYING';
  if (game.bossActive) {
    const bName = getBossName(game.bossLevel);
    el.bossTitle.textContent = game.bossEnraged
      ? `${bName} Lv.${game.bossLevel} · Enraged`
      : `${bName} · Lv.${game.bossLevel}`;
    el.bossHpText.textContent = `${game.bossHp} / ${game.bossMaxHp}`;
    el.bossFill.style.width = `${clamp((game.bossHp / game.bossMaxHp) * 100, 0, 100)}%`;
  }

  el.hudFuses.classList.toggle('is-shielded', game.shielded);
  const fuses = el.hudFuses.querySelectorAll('.fuse');
  if (game.mode === 'zen') {
    fuses.forEach((f) => {
      f.hidden = false;
      f.classList.add('is-lit');
      f.classList.remove('is-lost');
    });
    el.hudLivesText.textContent = 'Zen';
  } else if (game.mode === 'time') {
    fuses.forEach((f) => { f.hidden = true; });
    el.hudLivesText.textContent = game.shielded ? 'Shield' : 'Sprint';
  } else {
    fuses.forEach((f, idx) => {
      f.hidden = false;
      const lit = idx < game.lives;
      f.classList.toggle('is-lit', lit);
      f.classList.toggle('is-lost', !lit);
    });
    el.hudLivesText.textContent = `${game.lives}/${game.maxLives}`;
  }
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
  setTimeout(() => div.remove(), 720);
}

function spawnParticles(x, y, rgb, count = 20, speed = 260) {
  const actualCount = game.prefs.reducedFlash ? Math.min(8, Math.ceil(count * 0.4)) : count;
  for (let i = 0; i < actualCount; i++) {
    const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.45;
    const spd = speed * (0.4 + Math.random() * 0.78);
    game.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      size: 2 + Math.random() * 3.8,
      life: 1,
      decay: 1.65 + Math.random() * 1.1,
      rgb
    });
  }
}

function spawnRing(x, y, w, h, rgb, speed = 270) {
  game.rings.push({ x, y, w, h, rgb, life: 1, speed });
}

function triggerShake() {
  if (game.prefs.reducedFlash) return;
  el.shell.classList.remove('is-shaking');
  void el.shell.offsetWidth;
  el.shell.classList.add('is-shaking');
  if (game.shakeTimer) clearTimeout(game.shakeTimer);
  game.shakeTimer = setTimeout(() => {
    el.shell.classList.remove('is-shaking');
  }, 280);
}

function showBanner(text) {
  el.phaseBanner.textContent = text;
  el.phaseBanner.hidden = false;
  if (game.bannerTimer) clearTimeout(game.bannerTimer);
  game.bannerTimer = setTimeout(() => {
    el.phaseBanner.hidden = true;
  }, 1700);
}

function onBeatPulse() {
  game.beatGlow = game.prefs.reducedFlash ? 0.3 : 1;
  if (game.state === 'PLAYING' && !game.prefs.reducedFlash) {
    el.shell.classList.add('is-beat-pulse');
    if (game.beatPulseTimer) clearTimeout(game.beatPulseTimer);
    game.beatPulseTimer = setTimeout(() => {
      el.shell.classList.remove('is-beat-pulse');
    }, 110);
  }
}

function setState(next) {
  game.state = next;
  el.screenTitle.hidden = next !== 'TITLE_MENU';
  el.screenPause.hidden = next !== 'PAUSED';
  el.screenGameover.hidden = next !== 'GAME_OVER';
  el.hud.hidden = next === 'TITLE_MENU';
  el.bossBar.hidden = !game.bossActive || next !== 'PLAYING';
  el.targetBtn.hidden = next !== 'PLAYING' || game.beatType === 'chain';
  el.chainLayer.hidden = next !== 'PLAYING' || game.beatType !== 'chain';
  if (next !== 'PLAYING') {
    el.decoyBtn.hidden = true;
    el.powerupToken.hidden = true;
    game.decoyActive = false;
    game.tokenActive = false;
    game.isHolding = false;
    el.targetBtn.classList.remove('is-holding');
  }
  if (next === 'TITLE_MENU' || next === 'GAME_OVER') {
    if (!game.previewingTrack) sound.stopMusic();
  }
}

function checkLiveUnlocks() {
  const snapshot = {
    ...game.stats,
    bestScore: Math.max(game.stats.bestScore, game.score),
    maxCombo: Math.max(game.stats.maxCombo, game.maxCombo),
    totalPerfects: game.stats.totalPerfects + game.perfects
  };
  const skinRes = evaluateNewUnlocks(snapshot, game.skinState.unlocked);
  if (skinRes.newlyUnlocked.length > 0) {
    game.skinState.unlocked = skinRes.unlocked;
    saveSkinState(game.skinState);
    for (const skin of skinRes.newlyUnlocked) {
      game.runUnlocks.push(`Skin: ${skin.name}`);
      showBanner(`Skin Unlocked: ${skin.name}`);
    }
    sound.playUnlock();
  }

  const themeRes = evaluateThemeUnlocks(snapshot, game.themeState.unlocked);
  if (themeRes.newlyUnlocked.length > 0) {
    game.themeState.unlocked = themeRes.unlocked;
    saveThemeState(game.themeState);
    for (const theme of themeRes.newlyUnlocked) {
      game.runUnlocks.push(`Theme: ${theme.name}`);
      showBanner(`Arena Theme Unlocked: ${theme.name}`);
    }
    sound.playUnlock();
  }

  updateLockerProgress();
}

function startNewGame() {
  game.previewingTrack = false;
  game.dailyDate = getTodayDateKey();
  game.rng = game.mode === 'daily'
    ? createSeededRng(`${game.dailyDate}:${game.difficulty}`)
    : Math.random;
  game.dailyGoalMet = false;

  const p0 = PHASES[0];
  game.score = 0;
  game.lives = game.maxLives;
  game.shielded = false;
  game.timeLeft = MODES.time.durationSec;
  game.combo = 0;
  game.maxCombo = 0;
  game.hits = 0;
  game.perfects = 0;
  game.attempts = 0;
  game.phaseIndex = game.mode === 'bossrush' ? 4 : 0;
  game.bossActive = false;
  game.bossEnraged = false;
  game.bossLevel = 1;
  game.bossHp = 8;
  game.bossMaxHp = 8;
  game.bossesClearedThisRun = 0;
  game.nextBossAtHits = 34;
  game.feverCharge = 0;
  game.feverTimeLeft = 0;
  game.slowMoTimeLeft = 0;
  game.runUnlocks = [];
  game.particles = [];
  game.rings = [];
  game.decoyActive = false;
  game.tokenActive = false;
  game.beatsUntilToken = 6;
  game.beatCooldown = 0.22;
  game.beatResolved = false;
  game.beatType = 'single';
  game.isHolding = false;
  game.holdProgress = 0;
  game.lastSavedScoreId = null;
  game.lastRunSummary = null;
  el.popups.innerHTML = '';

  setTheme(p0.neon, p0.rgb, p0.bg);
  el.screenLocker.hidden = true;
  el.screenLeaderboard.hidden = true;
  el.screenAudio.hidden = true;
  el.screenAccess.hidden = true;
  setState('PLAYING');
  applyEquippedSkin();
  updateHud();
  syncTrackTempo();
  sound.playStart();
  sound.startMusic(onBeatPulse);

  game.targetX = game.width * 0.5;
  game.targetY = game.height * 0.52;

  if (game.mode === 'bossrush') {
    triggerBossEncounter();
  } else if (game.mode === 'daily') {
    showBanner(`Daily ${game.dailyDate} · Target ${getDailyGoal().toLocaleString()}`);
  }

  spawnNextBeat(game.mode !== 'bossrush');
}

function triggerBossEncounter() {
  game.bossActive = true;
  game.bossEnraged = false;
  game.bossMaxHp = 8 + (game.bossLevel - 1) * 2;
  game.bossHp = game.bossMaxHp;
  game.phaseIndex = 4;
  setTheme('#ff3b5c', '255, 59, 92', '#1e0b14');
  syncTrackTempo();
  sound.playBossEnter();
  showBanner(`${getBossName(game.bossLevel).toUpperCase()} · LV.${game.bossLevel}`);
  spawnRing(game.width * 0.5, game.height * 0.5, 320, 160, '255, 59, 92', 520);
  updateHud();
}

function damageBoss(amount = 1) {
  if (!game.bossActive) return;
  game.bossHp = Math.max(0, game.bossHp - amount);
  sound.playBossHit();

  if (!game.bossEnraged && game.bossHp > 0 && game.bossHp <= Math.ceil(game.bossMaxHp / 2)) {
    game.bossEnraged = true;
    syncTrackTempo();
    showBanner(`${getBossName(game.bossLevel)} ENRAGED · PHASE 2!`);
    spawnRing(game.width * 0.5, game.height * 0.48, 260, 120, '255, 212, 59', 480);
  }

  if (game.bossHp <= 0) {
    const bonus = 1500 + (game.bossLevel - 1) * (game.mode === 'bossrush' ? 750 : 500);
    game.score += bonus;
    game.bossesClearedThisRun += 1;
    game.stats.bossesDefeated = (game.stats.bossesDefeated || 0) + 1;
    if (game.mode === 'bossrush') {
      game.stats.bossRushBestWave = Math.max(game.stats.bossRushBestWave || 0, game.bossLevel);
    }
    saveStats(game.stats);

    if ((game.mode === 'classic' || game.mode === 'daily' || game.mode === 'bossrush') && game.lives < game.maxLives) {
      game.lives += 1;
    } else if (game.mode === 'time') {
      game.timeLeft += 8;
    }

    sound.playBossDefeat();
    showBanner(`${getBossName(game.bossLevel)} DEFEATED! +${bonus.toLocaleString()}`);
    spawnParticles(game.width * 0.5, game.height * 0.45, '255, 212, 59', 44, 380);
    spawnParticles(game.width * 0.5, game.height * 0.45, '255, 59, 92', 32, 320);
    spawnRing(game.width * 0.5, game.height * 0.45, 240, 110, '255, 212, 59', 560);

    game.bossLevel += 1;
    if (game.mode === 'bossrush') {
      // Escalate straight into the next Boss Rush wave
      game.bossActive = true;
      game.bossEnraged = false;
      game.bossMaxHp = 8 + (game.bossLevel - 1) * 2;
      game.bossHp = game.bossMaxHp;
      setTimeout(() => {
        if (game.state === 'PLAYING' && game.mode === 'bossrush') {
          showBanner(`NEXT CHALLENGER: ${getBossName(game.bossLevel)} · LV.${game.bossLevel}`);
          sound.playBossEnter();
        }
      }, 950);
    } else {
      game.bossActive = false;
      game.bossEnraged = false;
      game.nextBossAtHits = game.hits + 24;
      setTheme('#00f0ff', '0, 240, 255', '#0b1220');
    }

    syncTrackTempo();
    checkLiveUnlocks();
    updateHud();
  }
}

function chooseBeatType(phase) {
  if (game.hits < 3 && game.mode !== 'bossrush') return 'single';
  const r = rand();
  const chainCut = game.bossEnraged ? 0.28 : 0.2;
  if (phase.chains && r < chainCut) return 'chain';
  if (phase.id >= 2 && r < chainCut + 0.18) return 'double';
  if (phase.id >= 2 && r < chainCut + 0.34) return 'hold';
  return 'single';
}

function spawnChainSequence() {
  const b = getSafeBounds();
  const pts = [];
  for (let i = 0; i < 3; i++) {
    let px = b.minX + (b.maxX - b.minX) * (0.18 + i * 0.32);
    let py = b.minY + rand() * (b.maxY - b.minY);
    for (let attempt = 0; attempt < 8; attempt++) {
      const candX = b.minX + rand() * (b.maxX - b.minX);
      const candY = b.minY + rand() * (b.maxY - b.minY);
      if (pts.every((p) => Math.hypot(p.x - candX, p.y - candY) > 130)) {
        px = candX;
        py = candY;
        break;
      }
    }
    pts.push({ x: px, y: py });
  }

  game.beatType = 'chain';
  game.chainPoints = pts;
  game.chainStep = 0;
  game.chainTimer = 0;
  const diff = DIFFICULTIES[game.difficulty];
  const speedScale = game.bossEnraged ? 1.4 : game.bossActive ? 1.55 : 1.9;
  game.chainDuration = Math.max(2.15, diff.baseDuration * speedScale);
  game.beatResolved = false;

  el.targetBtn.hidden = true;
  el.chainLayer.hidden = false;
  el.chainNodes.forEach((node, i) => {
    positionNode(node, pts[i].x, pts[i].y);
    node.classList.remove('is-next', 'is-done');
    if (i === 0) node.classList.add('is-next');
  });
}

function handleChainTap(index) {
  if (game.state !== 'PLAYING' || game.beatType !== 'chain' || game.beatResolved) return;
  const pt = game.chainPoints[index];
  if (!pt) return;

  if (index !== game.chainStep) {
    game.attempts += 1;
    registerMiss(`HIT ${game.chainStep + 1} FIRST!`, pt.x, pt.y - 44, true);
    return;
  }

  sound.playChainStep(index);
  el.chainNodes[index].classList.remove('is-next');
  el.chainNodes[index].classList.add('is-done');
  spawnParticles(pt.x, pt.y, index === 2 ? '255, 212, 59' : '56, 189, 248', 14, 210);
  game.chainStep += 1;

  if (game.chainStep < 3) {
    el.chainNodes[game.chainStep].classList.add('is-next');
    spawnPopup(`${game.chainStep}/3`, pt.x, pt.y - 44, 'good');
  } else {
    game.attempts += 1;
    game.chainPoints.forEach((p, idx) => {
      spawnRing(p.x, p.y, 90, 90, idx === 2 ? '255, 212, 59' : '56, 189, 248', 290);
    });
    awardHit({
      basePts: 360,
      isPerfect: true,
      label: 'CHAIN 1-2-3',
      rgb: '56, 189, 248',
      popupX: pt.x,
      popupY: pt.y - 46,
      bossDmg: 2
    });
  }
}

function spawnNextBeat(forceCenter = false) {
  const diff = DIFFICULTIES[game.difficulty];
  const phase = PHASES[game.phaseIndex];
  const bounds = getSafeBounds();

  el.chainLayer.hidden = true;
  el.targetBtn.hidden = false;

  const chosenType = forceCenter ? 'single' : chooseBeatType(phase);
  if (chosenType === 'chain') {
    spawnChainSequence();
    return;
  }

  if (forceCenter || !phase.move) {
    game.targetX = game.width * 0.5;
    game.targetY = game.height * 0.52;
  } else {
    let nx = game.targetX;
    let ny = game.targetY;
    for (let i = 0; i < 6; i++) {
      nx = bounds.minX + rand() * (bounds.maxX - bounds.minX);
      ny = bounds.minY + rand() * (bounds.maxY - bounds.minY);
      if (Math.hypot(nx - game.targetX, ny - game.targetY) > 110) break;
    }
    game.targetX = nx;
    game.targetY = ny;
  }

  game.beatType = chosenType;
  game.isBonusBeat = game.beatType === 'single' && phase.id >= 2 && rand() < 0.22;
  game.doubleTapCount = 0;
  game.isHolding = false;
  game.holdProgress = 0;
  game.holdRequiredSec = clamp(diff.baseDuration * 0.42, 0.54, 0.85);

  const enragedFactor = game.bossEnraged ? 0.9 : 1;
  const ramp = Math.max(diff.minDuration, diff.baseDuration * phase.speedFactor * enragedFactor - (game.hits % 10) * 0.014);
  game.beatDuration = game.beatType === 'hold' ? ramp * 1.15 : ramp;
  game.beatProgress = 0;
  game.beatResolved = false;

  if (game.bossActive) {
    const pick = OVERDRIVE_COLORS[game.hits % OVERDRIVE_COLORS.length];
    setTheme(pick.neon, pick.rgb, phase.bg);
  }

  el.targetBtn.classList.remove('is-bonus', 'is-double', 'is-hold', 'is-holding', 'is-hit', 'is-miss', 'is-sweet-spot');
  el.targetPips.hidden = true;
  el.holdTrack.hidden = true;
  el.targetSub.hidden = true;
  el.holdFill.style.width = '0%';

  const cb = Boolean(game.prefs.colorblindCues);
  if (game.beatType === 'double') {
    el.targetBtn.classList.add('is-double');
    el.targetLabel.textContent = cb ? '◆ 2× TAP' : '2× TAP';
    el.targetPips.hidden = false;
    updateDoublePips();
  } else if (game.beatType === 'hold') {
    el.targetBtn.classList.add('is-hold');
    el.targetLabel.textContent = cb ? '▲ HOLD' : 'HOLD';
    el.targetSub.hidden = false;
    el.targetSub.textContent = 'Press & fill';
    el.holdTrack.hidden = false;
  } else if (game.isBonusBeat) {
    el.targetBtn.classList.add('is-bonus');
    el.targetLabel.textContent = cb ? '★ 2X!' : '2X!';
  } else {
    const word = TARGET_LABELS[Math.floor(rand() * TARGET_LABELS.length)];
    el.targetLabel.textContent = cb ? `● ${word}` : word;
  }
  positionNode(el.targetBtn, game.targetX, game.targetY);

  const decoyChance = game.bossEnraged ? 0.46 : 0.34;
  if (phase.decoys && game.mode !== 'zen' && !game.decoyActive && rand() < decoyChance) {
    let dx = bounds.minX;
    let dy = bounds.minY;
    for (let i = 0; i < 8; i++) {
      dx = bounds.minX + rand() * (bounds.maxX - bounds.minX);
      dy = bounds.minY + rand() * (bounds.maxY - bounds.minY);
      if (Math.hypot(dx - game.targetX, dy - game.targetY) > 195) break;
    }
    game.decoyActive = true;
    game.decoyTimer = 0;
    game.decoyDuration = Math.max(1.35, ramp * 1.15);
    game.decoyX = dx;
    game.decoyY = dy;
    const dWord = DECOY_LABELS[Math.floor(rand() * DECOY_LABELS.length)];
    el.decoyBtn.textContent = cb ? `✖ ${dWord}` : dWord;
    positionNode(el.decoyBtn, dx, dy);
    el.decoyBtn.hidden = false;
  }

  game.beatsUntilToken -= 1;
  if (game.beatsUntilToken <= 0 && !game.tokenActive && game.mode !== 'zen') {
    spawnPowerupToken();
    game.beatsUntilToken = 7 + Math.floor(rand() * 4);
  }
}

function updateDoublePips() {
  el.targetPips.querySelectorAll('.pip').forEach((p, idx) => p.classList.toggle('is-filled', idx < game.doubleTapCount));
}

function spawnPowerupToken() {
  const bounds = getSafeBounds();
  const choice = POWERUP_KINDS[Math.floor(rand() * POWERUP_KINDS.length)];
  let px = bounds.minX;
  let py = bounds.minY;
  for (let i = 0; i < 8; i++) {
    px = bounds.minX + rand() * (bounds.maxX - bounds.minX);
    py = bounds.minY + rand() * (bounds.maxY - bounds.minY);
    if (
      Math.hypot(px - game.targetX, py - game.targetY) > 175 &&
      (!game.decoyActive || Math.hypot(px - game.decoyX, py - game.decoyY) > 130)
    ) {
      break;
    }
  }
  game.tokenActive = true;
  game.tokenKind = choice;
  game.tokenTimer = 0;
  game.tokenDuration = 5.4;
  game.tokenX = px;
  game.tokenY = py;

  el.powerupToken.dataset.kind = choice.kind;
  el.powerupName.textContent = choice.label;
  el.powerupTimer.style.transform = 'scaleX(1)';
  positionNode(el.powerupToken, px, py);
  el.powerupToken.hidden = false;
}

function collectPowerup() {
  if (!game.tokenActive || !game.tokenKind) return;
  const { kind, duration } = game.tokenKind;
  const x = game.tokenX;
  const y = game.tokenY;
  game.tokenActive = false;
  el.powerupToken.hidden = true;

  if (kind === 'slow') {
    game.slowMoTimeLeft = duration;
    spawnPopup('SLOW-MO 6.5s', x, y - 24, 'power');
    spawnParticles(x, y, '56, 189, 248', 22, 240);
    sound.playPowerup();
    syncTrackTempo();
  } else if (kind === 'shield') {
    if (!game.shielded) {
      game.shielded = true;
      spawnPopup('SHIELD ON', x, y - 24, 'power');
    } else if ((game.mode === 'classic' || game.mode === 'daily' || game.mode === 'bossrush') && game.lives < game.maxLives) {
      game.lives += 1;
      spawnPopup('+1 FUSE', x, y - 24, 'power');
    } else {
      game.score += 200;
      spawnPopup('SHIELD +200', x, y - 24, 'power');
    }
    spawnParticles(x, y, '52, 211, 153', 22, 240);
    sound.playPowerup();
  } else if (kind === 'fever') {
    addFeverCharge(48);
    spawnPopup('FEVER BOOST', x, y - 24, 'power');
    spawnParticles(x, y, '255, 46, 189', 26, 260);
    sound.playPowerup();
  }
  updateHud();
}

function addFeverCharge(amount) {
  if (game.feverTimeLeft > 0) {
    game.feverTimeLeft = Math.min(8, game.feverTimeLeft + 0.35);
    return;
  }
  game.feverCharge = Math.min(100, game.feverCharge + amount);
  if (game.feverCharge >= 100) {
    game.feverCharge = 0;
    game.feverTimeLeft = 7.0;
    game.stats.feverTriggers += 1;
    saveStats(game.stats);
    if (game.mode === 'time') {
      game.timeLeft += 2;
      spawnPopup('FEVER +2s', game.width * 0.5, game.height * 0.34, 'bonus');
    }
    showBanner('Fever Mode · 3X Score!');
    sound.playFeverStart();
    spawnRing(game.targetX, game.targetY, 260, 120, '255, 46, 189', 480);
    syncTrackTempo();
    checkLiveUnlocks();
  }
}

function checkPhaseAdvance() {
  if (game.mode === 'bossrush') return;

  if (!game.bossActive && game.hits >= game.nextBossAtHits) {
    triggerBossEncounter();
    return;
  }
  if (game.bossActive) return;

  for (let i = Math.min(3, PHASES.length - 2); i > game.phaseIndex; i--) {
    if (game.hits >= PHASES[i].minHits) {
      game.phaseIndex = i;
      const p = PHASES[i];
      setTheme(p.neon, p.rgb, p.bg);
      syncTrackTempo();
      sound.playPhaseUp();
      showBanner(`Phase ${p.id}: ${p.name}`);
      spawnRing(game.targetX, game.targetY, 220, 90, p.rgb, 420);
      break;
    }
  }
}

function checkDailyGoalProgress() {
  if (game.mode !== 'daily' || game.dailyGoalMet) return;
  if (game.score >= getDailyGoal()) {
    game.dailyGoalMet = true;
    const today = game.dailyDate;
    const yesterday = getYesterdayDateKey();
    if (game.stats.dailyLastCompletedDate !== today) {
      game.stats.dailyStreak = game.stats.dailyLastCompletedDate === yesterday
        ? (game.stats.dailyStreak || 0) + 1
        : 1;
      game.stats.dailyLastCompletedDate = today;
      game.stats.dailyCompletedCount = (game.stats.dailyCompletedCount || 0) + 1;
      saveStats(game.stats);
    }
    sound.playUnlock();
    showBanner(`DAILY CHALLENGE CLEARED! Streak: ${game.stats.dailyStreak}d`);
    checkLiveUnlocks();
  }
}

function getButtonRect() {
  const r = el.targetBtn.getBoundingClientRect();
  return {
    cx: r.left + r.width / 2,
    cy: r.top + r.height / 2,
    w: Math.max(156, r.width),
    h: Math.max(70, r.height)
  };
}

function awardHit({ basePts, isPerfect, label, rgb, popupX, popupY, bossDmg = 1 }) {
  const diff = DIFFICULTIES[game.difficulty];
  const rect = getButtonRect();
  const px = popupX ?? rect.cx;
  const py = popupY ?? rect.cy - 44;

  game.beatResolved = true;
  game.hits += 1;
  game.combo += 1;
  game.maxCombo = Math.max(game.maxCombo, game.combo);
  if (isPerfect) game.perfects += 1;

  const comboMult = 1 + Math.floor(game.combo / 5) * 0.5;
  const bonusMult = game.isBonusBeat ? 2 : 1;
  const feverMult = game.feverTimeLeft > 0 ? 3 : 1;
  const pts = Math.round(basePts * comboMult * diff.scoreMult * bonusMult * feverMult);
  game.score += pts;

  addFeverCharge(isPerfect ? 14 : 7);

  if (game.bossActive) {
    damageBoss(bossDmg);
  }

  spawnPopup(`${label} +${pts}`, px, py, game.feverTimeLeft > 0 || game.isBonusBeat ? 'bonus' : isPerfect ? 'perfect' : 'good');
  spawnParticles(px, py + 44, rgb, isPerfect ? 26 : 15, isPerfect ? 300 : 210);
  spawnRing(rect.cx, rect.cy, rect.w, rect.h, rgb, isPerfect ? 380 : 240);

  el.targetBtn.classList.add('is-hit');
  bumpStat(el.hudScore);
  if (game.combo >= 3) bumpStat(el.hudCombo);
  checkPhaseAdvance();
  checkDailyGoalProgress();
  checkLiveUnlocks();
  updateHud();
  game.beatCooldown = game.beatType === 'chain' ? 0.24 : 0.14;
}

function handlePressDown() {
  if (game.state !== 'PLAYING' || game.beatResolved || game.beatCooldown > 0) return;

  if (game.beatType === 'chain') {
    handleChainTap(game.chainStep);
    return;
  }

  const diff = DIFFICULTIES[game.difficulty];
  const feverPad = game.feverTimeLeft > 0 ? 0.05 : 0;
  const delta = Math.abs(1 - game.beatProgress);
  const rect = getButtonRect();

  if (game.beatType === 'hold') {
    if (game.beatProgress >= 0.45 && game.beatProgress <= 1 + diff.goodWindow + feverPad) {
      game.isHolding = true;
      el.targetBtn.classList.add('is-holding');
      sound.playHoldStart();
    } else {
      game.attempts += 1;
      registerMiss('TOO EARLY', rect.cx, rect.cy - 36);
    }
    return;
  }

  if (game.beatType === 'double') {
    if (game.doubleTapCount === 0) {
      if (delta <= diff.goodWindow + feverPad + 0.04) {
        game.doubleTapCount = 1;
        game.beatProgress = 0.56;
        updateDoublePips();
        spawnPopup('1/2 TAP!', rect.cx, rect.cy - 40, 'good');
        spawnParticles(rect.cx, rect.cy, '56, 189, 248', 12, 180);
        sound.playDoubleTapFirst();
      } else {
        game.attempts += 1;
        registerMiss(game.beatProgress < 1 ? 'TOO EARLY' : 'TOO LATE', rect.cx, rect.cy - 36);
      }
      return;
    }

    game.attempts += 1;
    if (delta <= diff.goodWindow + feverPad + 0.06) {
      game.doubleTapCount = 2;
      updateDoublePips();
      const isPerf = delta <= diff.perfectWindow + feverPad + 0.03;
      sound.playPerfect(game.combo, true);
      awardHit({
        basePts: isPerf ? 230 : 140,
        isPerfect: isPerf,
        label: isPerf ? 'CHORD PERFECT' : 'CHORD HIT',
        rgb: '56, 189, 248'
      });
    } else {
      registerMiss('CHORD MISSED', rect.cx, rect.cy - 36);
    }
    return;
  }

  game.attempts += 1;
  if (delta <= diff.perfectWindow + feverPad) {
    sound.playPerfect(game.combo, game.isBonusBeat || game.feverTimeLeft > 0);
    awardHit({
      basePts: 150,
      isPerfect: true,
      label: game.isBonusBeat ? '2X PERFECT' : 'PERFECT',
      rgb: game.isBonusBeat ? '255, 212, 59' : game.feverTimeLeft > 0 ? '255, 46, 189' : game.currentRgb
    });
  } else if (delta <= diff.goodWindow + feverPad) {
    sound.playGood(game.combo);
    awardHit({
      basePts: 80,
      isPerfect: false,
      label: game.beatProgress < 1 ? 'EARLY' : 'LATE',
      rgb: game.currentRgb
    });
  } else {
    registerMiss(game.beatProgress < 1 ? 'TOO EARLY' : 'TOO LATE', rect.cx, rect.cy - 36);
  }
}

function handlePressUp() {
  if (!game.isHolding || game.state !== 'PLAYING' || game.beatType !== 'hold' || game.beatResolved) return;
  game.isHolding = false;
  el.targetBtn.classList.remove('is-holding');
  const rect = getButtonRect();
  game.attempts += 1;

  if (game.holdProgress >= 0.78) {
    sound.playHoldComplete(game.combo);
    awardHit({
      basePts: game.holdProgress >= 0.94 ? 240 : 150,
      isPerfect: game.holdProgress >= 0.94,
      label: game.holdProgress >= 0.94 ? 'MAX CHARGE' : 'CHARGED',
      rgb: '192, 132, 252',
      bossDmg: game.holdProgress >= 0.94 ? 2 : 1
    });
  } else {
    registerMiss('RELEASED EARLY', rect.cx, rect.cy - 36);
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
  if (resolveBeat) {
    game.beatResolved = true;
    game.beatCooldown = 0.28;
    game.isHolding = false;
    el.targetBtn.classList.remove('is-holding');
  }

  if (game.shielded) {
    game.shielded = false;
    sound.playShieldBlock();
    spawnPopup('SHIELD BLOCKED', x, y, 'dodge');
    spawnParticles(x, y + 26, '52, 211, 153', 18, 220);
    updateHud();
    return;
  }

  game.combo = 0;
  sound.playMiss();
  triggerShake();
  spawnPopup(label, x, y, 'miss');
  spawnParticles(x, y + 28, '255, 59, 92', 16, 220);

  el.targetBtn.classList.remove('is-miss');
  void el.targetBtn.offsetWidth;
  el.targetBtn.classList.add('is-miss');

  if (game.mode === 'classic' || game.mode === 'daily' || game.mode === 'bossrush') {
    game.lives = Math.max(0, game.lives - 1);
    updateHud();
    if (game.lives <= 0) finishGame(game.mode === 'bossrush' ? 'Overwhelmed by boss' : 'Circuit blown');
  } else if (game.mode === 'time') {
    game.timeLeft = Math.max(0, game.timeLeft - 2.0);
    spawnPopup('-2.0s', x, y + 22, 'miss');
    updateHud();
    if (game.timeLeft <= 0) finishGame("Time's up");
  } else {
    updateHud();
  }
}

function finishGame(reason = 'Run complete') {
  sound.stopMusic();
  const k = scoreKey(game.mode, game.difficulty);
  const prevBest = game.stats.bestByKey[k] || 0;
  const isNewBest = game.score > prevBest;
  if (isNewBest) game.stats.bestByKey[k] = game.score;
  game.stats.bestScore = Math.max(game.stats.bestScore, game.score);
  game.stats.maxCombo = Math.max(game.stats.maxCombo, game.maxCombo);
  game.stats.totalPerfects += game.perfects;
  game.stats.gamesPlayed += 1;
  if (game.mode === 'time') game.stats.timeAttackFinished += 1;
  if (game.mode === 'daily') {
    const today = game.dailyDate;
    const prevDaily = game.stats.dailyBestByDate[today] || 0;
    if (game.score > prevDaily) game.stats.dailyBestByDate[today] = game.score;
  }
  saveStats(game.stats);

  checkLiveUnlocks();

  const accuracy = game.attempts > 0 ? Math.round((game.perfects / game.attempts) * 100) : 0;
  const phase = PHASES[game.phaseIndex];
  const qualifies = qualifiesForLeaderboard(game.score, game.leaderboard);

  el.gameoverKicker.textContent = isNewBest
    ? 'New Best Score'
    : game.mode === 'daily' && game.dailyGoalMet
    ? `Daily Cleared · ${game.dailyDate}`
    : `${MODES[game.mode].label} · ${DIFFICULTIES[game.difficulty].label}`;
  el.gameoverScore.textContent = game.score.toLocaleString();
  el.gameoverSub.textContent = game.mode === 'bossrush'
    ? `${reason} on Boss Lv.${game.bossLevel} (${getBossName(game.bossLevel)})`
    : `${reason} on Phase ${phase.id} · ${phase.name}`;
  el.gameoverBest.textContent = (game.stats.bestByKey[k] || game.score).toLocaleString();
  el.gameoverCombo.textContent = `${game.maxCombo}x`;
  el.gameoverAccuracy.textContent = `${accuracy}%`;

  let fourthLabel = 'Bosses Cleared';
  let fourthVal = String(game.bossesClearedThisRun);
  if (game.mode === 'time') {
    fourthLabel = 'Total Hits';
    fourthVal = String(game.hits);
  } else if (game.mode === 'bossrush') {
    fourthLabel = 'Boss Wave';
    fourthVal = `Lv.${game.bossLevel}`;
  } else if (game.mode === 'daily') {
    fourthLabel = 'Daily Streak';
    fourthVal = `${game.stats.dailyStreak || 0}d`;
  }
  el.gameoverFourthLabel.textContent = fourthLabel;
  el.gameoverFourthVal.textContent = fourthVal;

  const skin = getSkinById(game.skinState.equipped);
  const theme = getThemeById(game.themeState.equipped);
  game.lastRunSummary = {
    initials: game.prefs.initials || 'ACE',
    score: game.score,
    maxCombo: game.maxCombo,
    accuracy,
    hits: game.hits,
    fourthLabel: fourthLabel.toUpperCase(),
    fourthVal,
    modeLabel: `${MODES[game.mode].label} · ${DIFFICULTIES[game.difficulty].label}`,
    kicker: el.gameoverKicker.textContent,
    skinName: skin.name,
    themeName: theme.name,
    neon: theme.neon || phase.neon,
    rgb: theme.rgb || phase.rgb,
    bg: theme.bg || phase.bg,
    footerNote: game.mode === 'daily'
      ? `DAILY ${game.dailyDate}`
      : game.mode === 'bossrush'
      ? `${game.bossesClearedThisRun} BOSSES DEFEATED`
      : 'LOCAL ARCADE RECORD'
  };

  el.sharePreview.hidden = true;

  if (game.runUnlocks.length > 0) {
    el.unlockCallout.hidden = false;
    el.unlockCallout.textContent = `Unlocked: ${game.runUnlocks.join(' · ')}`;
  } else {
    el.unlockCallout.hidden = true;
  }

  el.initialsForm.hidden = !qualifies;
  if (qualifies) {
    el.initialsInput.value = game.prefs.initials || 'ACE';
    setTimeout(() => el.initialsInput.focus(), 60);
  }

  sound.playGameOver();
  syncTitleStats();
  setState('GAME_OVER');
}

function togglePause() {
  if (game.state === 'PLAYING') {
    sound.stopMusic();
    setState('PAUSED');
  } else if (game.state === 'PAUSED') {
    game.lastFrame = performance.now();
    setState('PLAYING');
    syncTrackTempo();
    sound.startMusic(onBeatPulse);
  }
}

function returnToMenu() {
  game.previewingTrack = false;
  sound.stopMusic();
  const orig = PHASES[0];
  game.phaseIndex = 0;
  game.bossActive = false;
  game.bossEnraged = false;
  setTheme(orig.neon, orig.rgb, orig.bg);
  syncAudioUI();
  syncTitleStats();
  applyEquippedSkin();
  setState('TITLE_MENU');
}

function openLocker() {
  renderLocker();
  el.screenLocker.hidden = false;
}

function renderLocker() {
  el.lockerGrid.innerHTML = '';
  document.querySelectorAll('[data-locker-tab]').forEach((tab) => {
    const active = tab.dataset.lockerTab === game.lockerTab;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  if (game.lockerTab === 'themes') {
    el.lockerSubtitle.textContent = `${game.themeState.unlocked.length} of ${ARENA_THEMES.length} arena floor themes unlocked.`;
    ARENA_THEMES.forEach((theme) => {
      const isUnlocked = game.themeState.unlocked.includes(theme.id);
      const isEquipped = game.themeState.equipped === theme.id;

      const card = document.createElement('div');
      card.className = 'skin-card';
      if (isEquipped) card.classList.add('is-equipped');
      if (!isUnlocked) card.classList.add('is-locked');

      const swatch = document.createElement('div');
      swatch.className = 'theme-swatch';
      swatch.style.background = theme.bg;
      swatch.style.color = theme.neon || '#14ff62';
      if (theme.sunDisc) {
        const sun = document.createElement('div');
        sun.className = 'theme-swatch-sun';
        sun.style.background = `linear-gradient(180deg, #ffd43b, ${theme.neon || '#ff3b5c'})`;
        swatch.appendChild(sun);
      }
      const grid = document.createElement('div');
      grid.className = 'theme-swatch-grid';
      swatch.appendChild(grid);

      const name = document.createElement('div');
      name.className = 'skin-name';
      name.textContent = theme.name;

      const req = document.createElement('div');
      req.className = 'skin-req';
      req.textContent = isUnlocked ? theme.description : `${theme.requirement} (${theme.progress(game.stats)})`;

      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'skin-action';
      if (isEquipped) {
        action.textContent = 'Equipped';
        action.classList.add('is-equipped');
      } else if (isUnlocked) {
        action.textContent = 'Equip';
        action.addEventListener('click', () => {
          game.themeState.equipped = theme.id;
          saveThemeState(game.themeState);
          const p0 = PHASES[0];
          setTheme(p0.neon, p0.rgb, p0.bg);
          sound.playTick();
          renderLocker();
        });
      } else {
        action.textContent = 'Locked';
        action.disabled = true;
      }

      card.appendChild(swatch);
      card.appendChild(name);
      card.appendChild(req);
      card.appendChild(action);
      el.lockerGrid.appendChild(card);
    });
    return;
  }

  el.lockerSubtitle.textContent = `${game.skinState.unlocked.length} of ${SKINS.length} tube styles unlocked.`;
  SKINS.forEach((skin) => {
    const isUnlocked = game.skinState.unlocked.includes(skin.id);
    const isEquipped = game.skinState.equipped === skin.id;

    const card = document.createElement('div');
    card.className = 'skin-card';
    if (isEquipped) card.classList.add('is-equipped');
    if (!isUnlocked) card.classList.add('is-locked');

    const stage = document.createElement('div');
    stage.className = 'skin-stage';
    const preview = document.createElement('span');
    preview.className = `neon-button ${skin.className}`;
    preview.textContent = 'Neon';
    stage.appendChild(preview);

    const name = document.createElement('div');
    name.className = 'skin-name';
    name.textContent = skin.name;

    const req = document.createElement('div');
    req.className = 'skin-req';
    req.textContent = isUnlocked ? skin.description : `${skin.requirement} (${skin.progress(game.stats)})`;

    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'skin-action';
    if (isEquipped) {
      action.textContent = 'Equipped';
      action.classList.add('is-equipped');
    } else if (isUnlocked) {
      action.textContent = 'Equip';
      action.addEventListener('click', () => {
        game.skinState.equipped = skin.id;
        saveSkinState(game.skinState);
        applyEquippedSkin();
        sound.playTick();
        renderLocker();
      });
    } else {
      action.textContent = 'Locked';
      action.disabled = true;
    }

    card.appendChild(stage);
    card.appendChild(name);
    card.appendChild(req);
    card.appendChild(action);
    el.lockerGrid.appendChild(card);
  });
}

function openLeaderboard() {
  game.clearConfirmArmed = false;
  el.btnClearScores.textContent = 'Clear Scores';
  renderLeaderboard();
  el.screenLeaderboard.hidden = false;
}

function renderLeaderboard() {
  game.leaderboard = loadLeaderboard();
  el.lbTableWrap.innerHTML = '';

  document.querySelectorAll('[data-lb-filter]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.lbFilter === game.lbFilter);
  });

  const filtered = game.lbFilter === 'all'
    ? game.leaderboard
    : game.leaderboard.filter((entry) => entry.mode === game.lbFilter);

  if (filtered.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'lb-empty';
    empty.textContent = game.lbFilter === 'all'
      ? 'No saved runs yet. Finish a game to claim the first Top 10 spot.'
      : `No saved runs in ${MODES[game.lbFilter]?.label || game.lbFilter} yet.`;
    el.lbTableWrap.appendChild(empty);
    el.btnClearScores.hidden = game.leaderboard.length === 0;
    return;
  }

  el.btnClearScores.hidden = false;
  const table = document.createElement('table');
  table.className = 'lb-table';

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  ['#', 'Player', 'Mode', 'Score', 'Combo', 'Acc'].forEach((label, idx) => {
    const th = document.createElement('th');
    th.textContent = label;
    if (idx >= 3) th.classList.add('lb-num');
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  filtered.forEach((entry, idx) => {
    const tr = document.createElement('tr');
    if (entry.id === game.lastSavedScoreId) tr.classList.add('is-new');
    [
      { text: String(idx + 1), cls: 'lb-num' },
      { text: entry.initials, cls: 'lb-init' },
      { text: `${MODES[entry.mode]?.label || entry.mode} · ${DIFFICULTIES[entry.difficulty]?.label || entry.difficulty}`, cls: '' },
      { text: entry.score.toLocaleString(), cls: 'lb-num' },
      { text: `${entry.maxCombo}x`, cls: 'lb-num' },
      { text: `${entry.accuracy}%`, cls: 'lb-num' }
    ].forEach((c) => {
      const td = document.createElement('td');
      td.textContent = c.text;
      if (c.cls) td.className = c.cls;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  el.lbTableWrap.appendChild(table);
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

function drawSynthwaveBackdrop(dt) {
  const w = game.width;
  const h = game.height;
  const horizonY = h * 0.64;
  const arenaTheme = getThemeById(game.themeState.equipped);
  const rgb = game.bossActive
    ? '255, 59, 92'
    : game.feverTimeLeft > 0
    ? '255, 46, 189'
    : arenaTheme.floorRgb || game.currentRgb;
  const scrollSpeed = game.prefs.reducedFlash
    ? 0.35
    : game.slowMoTimeLeft > 0
    ? 0.45
    : game.bossActive
    ? 1.55
    : game.feverTimeLeft > 0
    ? 1.35
    : 0.9;

  game.beatGlow = Math.max(0, game.beatGlow - dt * 2.6);
  game.gridScroll = (game.gridScroll + dt * scrollSpeed) % 1;

  const gridDim = game.prefs.highContrast ? 0.42 : 1;

  // Optional Retro Sun Disc behind horizon for Sunset / Crimson themes
  if (arenaTheme.sunDisc && !game.prefs.highContrast) {
    const sunR = Math.min(w * 0.14, 118);
    const sunX = w / 2;
    const sunY = horizonY - sunR * 0.28;
    ctx.save();
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, horizonY);
    sunGrad.addColorStop(0, 'rgba(255, 212, 59, 0.36)');
    sunGrad.addColorStop(1, `rgba(${rgb}, 0.14)`);
    ctx.fillStyle = sunGrad;
    ctx.fill();
    ctx.restore();
  }

  // Horizon equalizer bars
  const barCount = Math.max(20, Math.min(44, Math.floor(w / 32)));
  const eqLevels = sound.getEqualizerLevels(barCount, dt);
  const gap = 4;
  const totalW = Math.min(w * 0.86, 1120);
  const startX = (w - totalW) / 2;
  const barW = (totalW - gap * (barCount - 1)) / barCount;
  const maxBarH = Math.min(96, h * 0.14);

  ctx.save();
  for (let i = 0; i < barCount; i++) {
    const level = eqLevels[i];
    const bh = Math.max(3, level * maxBarH);
    const bx = startX + i * (barW + gap);
    const alpha = (0.14 + level * 0.34) * gridDim;
    ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
    ctx.fillRect(bx, horizonY - bh, barW, bh);
  }
  ctx.restore();

  // Perspective neon floor grid
  ctx.save();
  const horizonAlpha = (0.22 + game.beatGlow * 0.28) * gridDim;
  ctx.strokeStyle = `rgba(${rgb}, ${horizonAlpha})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(w, horizonY);
  ctx.stroke();

  const rayCount = 14;
  const centerX = w / 2;
  ctx.strokeStyle = `rgba(${rgb}, ${(0.09 + game.beatGlow * 0.12) * gridDim})`;
  ctx.lineWidth = 1;
  for (let i = -rayCount; i <= rayCount; i++) {
    const bottomX = centerX + (i / rayCount) * w * 1.15;
    const topX = centerX + (i / rayCount) * w * 0.18;
    ctx.beginPath();
    ctx.moveTo(topX, horizonY);
    ctx.lineTo(bottomX, h);
    ctx.stroke();
  }

  const rowCount = 10;
  for (let r = 0; r < rowCount; r++) {
    const depth = (r + game.gridScroll) / rowCount;
    const curved = Math.pow(depth, 2.2);
    const y = horizonY + curved * (h - horizonY);
    const alpha = ((0.04 + curved * 0.18) + game.beatGlow * 0.08) * gridDim;
    ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();

    if (arenaTheme.gridStyle === 'circuit' && r % 2 === 0 && !game.prefs.highContrast) {
      ctx.fillStyle = `rgba(${rgb}, ${alpha * 1.4})`;
      for (let c = -6; c <= 6; c += 3) {
        const nx = centerX + (c / rayCount) * (w * 0.18 + curved * w * 0.97);
        ctx.fillRect(nx - 2, y - 2, 4, 4);
      }
    }
  }

  if (arenaTheme.gridStyle === 'prism' && !game.prefs.highContrast) {
    ctx.strokeStyle = `rgba(${rgb}, ${0.08 * gridDim})`;
    for (let i = -8; i <= 8; i += 2) {
      ctx.beginPath();
      ctx.moveTo(centerX + i * w * 0.05, horizonY);
      ctx.lineTo(centerX + (i + 4) * w * 0.16, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(centerX + i * w * 0.05, horizonY);
      ctx.lineTo(centerX + (i - 4) * w * 0.16, h);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawChainConnectors() {
  if (game.beatType !== 'chain' || game.chainPoints.length < 3 || game.beatResolved) return;
  const pts = game.chainPoints;

  ctx.save();
  for (let i = 0; i < 2; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const done = i < game.chainStep;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = done ? 'rgba(255, 212, 59, 0.72)' : 'rgba(56, 189, 248, 0.48)';
    ctx.lineWidth = done ? 3.5 : 2.5;
    ctx.setLineDash(done ? [] : [8, 8]);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const next = pts[game.chainStep];
  if (next) {
    const rem = clamp(1 - game.chainTimer / game.chainDuration, 0, 1);
    const radius = 56;
    ctx.beginPath();
    ctx.arc(next.x, next.y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rem);
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.92)';
    ctx.lineWidth = 4;
    ctx.shadowColor = 'rgba(255, 212, 59, 0.85)';
    ctx.shadowBlur = game.prefs.reducedFlash ? 0 : 14;
    ctx.stroke();
  }
  ctx.restore();
}

function updateAndRender(dt) {
  ctx.clearRect(0, 0, game.width, game.height);

  drawSynthwaveBackdrop(dt);

  for (const m of game.motes) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.y < -10) {
      m.y = game.height + 10;
      m.x = Math.random() * game.width;
    }
    if (m.x < -10) m.x = game.width + 10;
    if (m.x > game.width + 10) m.x = -10;
    if (!game.prefs.highContrast) {
      ctx.fillStyle = `rgba(${game.feverTimeLeft > 0 ? '255, 46, 189' : game.currentRgb}, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (game.state === 'PLAYING') {
    const slowScale = game.slowMoTimeLeft > 0 ? 0.58 : 1;

    if (game.slowMoTimeLeft > 0) {
      game.slowMoTimeLeft = Math.max(0, game.slowMoTimeLeft - dt);
      if (game.slowMoTimeLeft === 0) syncTrackTempo();
    }
    if (game.feverTimeLeft > 0) {
      game.feverTimeLeft = Math.max(0, game.feverTimeLeft - dt);
      if (game.feverTimeLeft === 0) syncTrackTempo();
    }

    if (game.mode === 'time') {
      game.timeLeft = Math.max(0, game.timeLeft - dt);
      if (game.timeLeft <= 0) {
        updateHud();
        finishGame("Time's up");
        return;
      }
    }

    if (game.tokenActive) {
      game.tokenTimer += dt;
      el.powerupTimer.style.transform = `scaleX(${clamp(1 - game.tokenTimer / game.tokenDuration, 0, 1)})`;
      if (game.tokenTimer >= game.tokenDuration) {
        game.tokenActive = false;
        el.powerupToken.hidden = true;
      }
    }

    if (game.decoyActive) {
      game.decoyTimer += dt * slowScale;
      if (game.decoyTimer >= game.decoyDuration) {
        const dx = game.decoyX;
        const dy = game.decoyY;
        game.decoyActive = false;
        el.decoyBtn.hidden = true;
        game.score += 100;
        spawnPopup('DODGED +100', dx, dy - 28, 'dodge');
        checkDailyGoalProgress();
        sound.playDodge();
      }
    }

    if (game.isHolding && game.beatType === 'hold' && !game.beatResolved) {
      game.holdProgress = Math.min(1, game.holdProgress + dt / game.holdRequiredSec);
      el.holdFill.style.width = `${Math.round(game.holdProgress * 100)}%`;
      if (game.holdProgress >= 1) {
        game.isHolding = false;
        el.targetBtn.classList.remove('is-holding');
        game.attempts += 1;
        sound.playHoldComplete(game.combo);
        awardHit({
          basePts: 260,
          isPerfect: true,
          label: 'MAX CHARGE',
          rgb: '192, 132, 252',
          bossDmg: 2
        });
      }
    }

    if (game.beatCooldown > 0) {
      game.beatCooldown -= dt;
      if (game.beatCooldown <= 0 && game.beatResolved && (game.mode === 'zen' || game.mode === 'time' || game.lives > 0)) {
        spawnNextBeat(false);
      }
    } else if (!game.beatResolved) {
      if (game.beatType === 'chain') {
        game.chainTimer += dt * slowScale;
        drawChainConnectors();
        if (game.chainTimer >= game.chainDuration) {
          game.attempts += 1;
          const next = game.chainPoints[game.chainStep] || { x: game.width * 0.5, y: game.height * 0.5 };
          registerMiss('CHAIN EXPIRED', next.x, next.y - 40, true);
        }
      } else {
        if (!game.isHolding) {
          game.beatProgress += (dt * slowScale) / game.beatDuration;
        }

        const diff = DIFFICULTIES[game.difficulty];
        const feverPad = game.feverTimeLeft > 0 ? 0.05 : 0;
        const delta = Math.abs(1 - game.beatProgress);
        el.targetBtn.classList.toggle('is-sweet-spot', delta <= diff.goodWindow + feverPad);

        const rect = getButtonRect();
        const scale = Math.max(0.96, 1 + (1 - game.beatProgress) * 1.18);
        const rw = rect.w * scale + 12;
        const rh = rect.h * scale + 12;
        const rx = rect.cx - rw / 2;
        const ry = rect.cy - rh / 2;
        const ringRgb = game.beatType === 'double'
          ? '56, 189, 248'
          : game.beatType === 'hold'
          ? '192, 132, 252'
          : game.isBonusBeat
          ? '255, 212, 59'
          : game.feverTimeLeft > 0
          ? '255, 46, 189'
          : game.currentRgb;

        const inPerfect = delta <= diff.perfectWindow + feverPad;
        const inGood = delta <= diff.goodWindow + feverPad;

        ctx.save();
        drawRoundedRect(rx, ry, rw, rh, 14 + scale * 4);
        if (game.prefs.colorblindCues) {
          if (game.beatType === 'hold') ctx.setLineDash([10, 6]);
          else if (game.beatType === 'double') ctx.setLineDash([4, 5]);
        }
        ctx.strokeStyle = game.prefs.highContrast && inPerfect
          ? '#ffffff'
          : inPerfect
          ? `rgba(${ringRgb}, 0.98)`
          : inGood
          ? `rgba(${ringRgb}, 0.85)`
          : `rgba(${ringRgb}, ${clamp(0.24 + game.beatProgress * 0.52, 0.24, 0.78)})`;
        ctx.lineWidth = (inPerfect ? 4.5 : inGood ? 3.5 : 2.5) + (game.prefs.highContrast ? 1 : 0);
        ctx.shadowColor = `rgba(${ringRgb}, 0.9)`;
        ctx.shadowBlur = game.prefs.reducedFlash ? 0 : inPerfect ? 22 : inGood ? 14 : 8;
        ctx.stroke();
        ctx.restore();

        if (game.beatProgress > 0.55) {
          ctx.save();
          drawRoundedRect(rect.cx - rect.w / 2 - 3, rect.cy - rect.h / 2 - 3, rect.w + 6, rect.h + 6, 14);
          ctx.strokeStyle = `rgba(255, 255, 255, ${inPerfect ? 0.68 : 0.2})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
        }

        if (!game.isHolding && game.beatProgress > 1 + diff.goodWindow + feverPad + 0.04) {
          game.attempts += 1;
          registerMiss('MISSED', rect.cx, rect.cy - 36);
        }
      }
    }

    updateHud();
  }

  for (let i = game.rings.length - 1; i >= 0; i--) {
    const r = game.rings[i];
    r.life -= dt * 2.1;
    if (r.life <= 0) {
      game.rings.splice(i, 1);
      continue;
    }
    r.w += r.speed * dt;
    r.h += r.speed * 0.55 * dt;
    if (!game.prefs.reducedFlash) {
      ctx.save();
      drawRoundedRect(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, 18);
      ctx.strokeStyle = `rgba(${r.rgb}, ${r.life * 0.72})`;
      ctx.lineWidth = 2.5 * r.life + 1;
      ctx.stroke();
      ctx.restore();
    }
  }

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
  requestAnimationFrame(loop);
}

function wireEvents() {
  window.addEventListener('resize', resizeCanvas);

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      game.mode = btn.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('is-active', b === btn));
      sound.playTick();
      syncTitleStats();
    });
  });

  document.querySelectorAll('[data-difficulty]').forEach((btn) => {
    btn.addEventListener('click', () => {
      game.difficulty = btn.dataset.difficulty;
      document.querySelectorAll('[data-difficulty]').forEach((b) => b.classList.toggle('is-active', b === btn));
      sound.playTick();
      syncTitleStats();
    });
  });

  el.btnStart.addEventListener('click', startNewGame);
  el.btnHeroPlay.addEventListener('click', startNewGame);

  // Audio controls
  document.querySelectorAll('[data-music-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.setMusicStyle(btn.dataset.musicStyle);
      syncAudioUI();
    });
  });

  const bindVolSlider = (input, isMusic) => {
    input.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      if (isMusic) sound.setMusicVolume(val);
      else sound.setSfxVolume(val);
      syncAudioUI();
    });
  };
  bindVolSlider(el.titleMusicVol, true);
  bindVolSlider(el.pauseMusicVol, true);
  bindVolSlider(el.titleSfxVol, false);
  bindVolSlider(el.pauseSfxVol, false);

  const onToggleMusic = () => { sound.toggleMusic(); syncAudioUI(); };
  const onToggleSfx = () => { sound.toggleSfx(); syncAudioUI(); };
  el.btnMusic.addEventListener('click', onToggleMusic);
  el.btnPauseMusic.addEventListener('click', onToggleMusic);
  el.btnSfx.addEventListener('click', onToggleSfx);
  el.btnPauseSfx.addEventListener('click', onToggleSfx);

  const closeAudioModal = () => {
    if (game.previewingTrack) {
      game.previewingTrack = false;
      sound.stopMusic();
    }
    el.screenAudio.hidden = true;
    syncAudioUI();
  };
  el.btnOpenAudio.addEventListener('click', () => {
    syncAudioUI();
    el.screenAudio.hidden = false;
  });
  el.btnCloseAudio.addEventListener('click', closeAudioModal);
  el.btnAudioDone.addEventListener('click', closeAudioModal);
  el.btnAudioPreview.addEventListener('click', () => {
    if (game.previewingTrack) {
      game.previewingTrack = false;
      sound.stopMusic();
    } else {
      game.previewingTrack = true;
      syncTrackTempo();
      sound.startMusic(onBeatPulse);
    }
    syncAudioUI();
  });

  // Accessibility modal
  const openAccessModal = () => {
    applyAccessibilityPrefs();
    el.screenAccess.hidden = false;
  };
  const closeAccessModal = () => {
    el.screenAccess.hidden = true;
  };
  el.btnOpenAccess.addEventListener('click', openAccessModal);
  el.btnPauseAccess.addEventListener('click', openAccessModal);
  el.btnCloseAccess.addEventListener('click', closeAccessModal);
  el.btnAccessDone.addEventListener('click', closeAccessModal);
  el.btnAccessReset.addEventListener('click', () => {
    game.prefs.reducedFlash = false;
    game.prefs.highContrast = false;
    game.prefs.colorblindCues = false;
    savePrefs(game.prefs);
    applyAccessibilityPrefs();
    sound.playTick();
  });

  const bindAccessOpt = (input, key) => {
    input.addEventListener('change', (e) => {
      game.prefs[key] = Boolean(e.target.checked);
      savePrefs(game.prefs);
      applyAccessibilityPrefs();
      sound.playTick();
    });
  };
  bindAccessOpt(el.optReducedFlash, 'reducedFlash');
  bindAccessOpt(el.optHighContrast, 'highContrast');
  bindAccessOpt(el.optColorblindCues, 'colorblindCues');

  // Locker & Tabs
  el.btnOpenLocker.addEventListener('click', openLocker);
  el.btnCloseLocker.addEventListener('click', () => { el.screenLocker.hidden = true; });
  document.querySelectorAll('[data-locker-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      game.lockerTab = tab.dataset.lockerTab;
      sound.playTick();
      renderLocker();
    });
  });

  // Leaderboard & Filter Tabs
  el.btnOpenScores.addEventListener('click', openLeaderboard);
  el.btnGameoverScores.addEventListener('click', openLeaderboard);
  el.btnCloseScores.addEventListener('click', () => { el.screenLeaderboard.hidden = true; });
  el.btnScoresDone.addEventListener('click', () => { el.screenLeaderboard.hidden = true; });
  document.querySelectorAll('[data-lb-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      game.lbFilter = btn.dataset.lbFilter;
      sound.playTick();
      renderLeaderboard();
    });
  });

  el.btnClearScores.addEventListener('click', () => {
    if (!game.clearConfirmArmed) {
      game.clearConfirmArmed = true;
      el.btnClearScores.textContent = 'Confirm Clear';
      if (game.clearConfirmTimer) clearTimeout(game.clearConfirmTimer);
      game.clearConfirmTimer = setTimeout(() => {
        game.clearConfirmArmed = false;
        el.btnClearScores.textContent = 'Clear Scores';
      }, 3000);
      return;
    }
    clearLeaderboard();
    game.lastSavedScoreId = null;
    game.clearConfirmArmed = false;
    el.btnClearScores.textContent = 'Clear Scores';
    renderLeaderboard();
  });

  el.initialsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = el.initialsInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'ACE';
    game.prefs.initials = raw;
    savePrefs(game.prefs);
    if (game.lastRunSummary) game.lastRunSummary.initials = raw;
    const accuracy = game.attempts > 0 ? Math.round((game.perfects / game.attempts) * 100) : 0;
    const { list, savedId } = addLeaderboardEntry({
      initials: raw,
      score: game.score,
      mode: game.mode,
      difficulty: game.difficulty,
      maxCombo: game.maxCombo,
      accuracy
    });
    game.leaderboard = list;
    game.lastSavedScoreId = savedId;
    el.initialsForm.hidden = true;
    sound.playTick();
    openLeaderboard();
  });

  // Shareable PNG Score Card
  el.btnShareCard.addEventListener('click', async () => {
    if (!game.lastRunSummary) return;
    const dataUrl = renderScoreCardDataUrl(game.lastRunSummary);
    el.sharePreviewImg.src = dataUrl;
    el.sharePreview.hidden = false;
    const fileSlug = `${game.lastRunSummary.initials}-${game.lastRunSummary.score}`.toLowerCase();
    const outcome = await shareOrDownloadScoreCard(dataUrl, `neon-pulse-${fileSlug}.png`);
    el.sharePreviewStatus.textContent = outcome === 'shared'
      ? 'Score card shared!'
      : 'Score card downloaded as PNG';
    sound.playTick();
  });

  // Pause & nav
  el.btnPause.addEventListener('click', togglePause);
  el.btnResume.addEventListener('click', togglePause);
  el.btnPauseRestart.addEventListener('click', startNewGame);
  el.btnPauseMenu.addEventListener('click', returnToMenu);
  el.btnPlayAgain.addEventListener('click', startNewGame);
  el.btnGameoverMenu.addEventListener('click', returnToMenu);

  // Chain node taps
  el.chainNodes.forEach((node) => {
    node.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      handleChainTap(Number(node.dataset.chainIndex));
    });
  });

  // Arena pointer events
  el.arena.addEventListener('pointerdown', (e) => {
    if (game.state !== 'PLAYING') return;
    if (e.target === el.powerupToken || el.powerupToken.contains(e.target)) {
      e.preventDefault();
      collectPowerup();
      return;
    }
    if (e.target === el.decoyBtn || el.decoyBtn.contains(e.target)) {
      e.preventDefault();
      handleDecoyTap();
      return;
    }
    if (game.beatType === 'chain') return;
    e.preventDefault();
    handlePressDown();
  });

  window.addEventListener('pointerup', () => handlePressUp());
  window.addEventListener('pointercancel', () => handlePressUp());

  window.addEventListener('keydown', (e) => {
    if (document.activeElement === el.initialsInput) return;

    if (e.code === 'Escape') {
      if (!el.screenAccess.hidden) { closeAccessModal(); return; }
      if (!el.screenAudio.hidden) { closeAudioModal(); return; }
      if (!el.screenLocker.hidden) { el.screenLocker.hidden = true; return; }
      if (!el.screenLeaderboard.hidden) { el.screenLeaderboard.hidden = true; return; }
      if (game.state === 'PLAYING' || game.state === 'PAUSED') { e.preventDefault(); togglePause(); }
      return;
    }
    if (e.code === 'KeyP' && (game.state === 'PLAYING' || game.state === 'PAUSED')) {
      e.preventDefault();
      togglePause();
      return;
    }
    if (e.code === 'KeyN') { onToggleMusic(); return; }
    if (e.code === 'KeyM') { onToggleSfx(); return; }

    if (game.state === 'PLAYING' && game.beatType === 'chain') {
      if (e.key === '1') { e.preventDefault(); handleChainTap(0); return; }
      if (e.key === '2') { e.preventDefault(); handleChainTap(1); return; }
      if (e.key === '3') { e.preventDefault(); handleChainTap(2); return; }
    }

    if ((e.code === 'KeyF' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && game.state === 'PLAYING' && game.tokenActive) {
      e.preventDefault();
      collectPowerup();
      return;
    }

    if (e.code === 'Space' || e.code === 'Enter') {
      if (game.state === 'PLAYING') {
        e.preventDefault();
        if (!e.repeat) handlePressDown();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') handlePressUp();
  });
}

// Boot
resizeCanvas();
seedMotes();
syncAudioUI();
applyAccessibilityPrefs();
applyEquippedSkin();
syncTitleStats();
wireEvents();
setState('TITLE_MENU');
game.lastFrame = performance.now();
requestAnimationFrame(loop);
